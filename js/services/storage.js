import { SEED_DATA } from "../config/seed.js";

const DATABASE_KEY = "incomend_database_v1";
const DATABASE_VERSION = 5;
const COLLECTIONS = [
  "users",
  "items",
  "borrowings",
  "borrowing_details",
  "returns",
  "sanctions",
  "notifications",
  "email_logs"
];

const ID_FIELDS = Object.freeze({
  users: "id_account",
  items: "id_item",
  borrowings: "id_borrowing",
  borrowing_details: "id_detail",
  returns: "id_return",
  sanctions: "id_sanction",
  notifications: "id_notification",
  email_logs: "id_email"
});

let memoryFallback = null;

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function readRaw() {
  try {
    return window.localStorage.getItem(DATABASE_KEY);
  } catch (_error) {
    return memoryFallback;
  }
}

function writeRaw(value) {
  try {
    window.localStorage.setItem(DATABASE_KEY, value);
  } catch (_error) {
    memoryFallback = value;
  }
}

function migrateToV2(database) {
  // Versi 1 menyimpan stok berkurang saat persetujuan dan memiliki field kondisi barang.
  // Versi 2 langsung memotong stok saat pengajuan dibuat, jadi data lama diselaraskan.
  database.items.forEach((item) => {
    delete item.condition;
  });

  const detailsByBorrowing = new Map();
  database.borrowing_details.forEach((detail) => {
    const list = detailsByBorrowing.get(detail.id_borrowing) || [];
    list.push(detail);
    detailsByBorrowing.set(detail.id_borrowing, list);
  });

  database.borrowings.forEach((borrowing) => {
    if (borrowing.stock_deducted === true) return;

    const details = detailsByBorrowing.get(borrowing.id_borrowing) || [];
    if (["Approved", "Returned"].includes(borrowing.status)) {
      // Stok sudah dipotong saat persetujuan pada versi lama.
      borrowing.stock_deducted = true;
      return;
    }

    if (borrowing.status === "Validated") {
      // Stok sudah dikembalikan saat validasi pada versi lama.
      borrowing.stock_deducted = false;
      return;
    }

    if (borrowing.status === "Pending") {
      borrowing.stock_deducted = true;
      details.forEach((detail) => {
        const item = database.items.find((entry) => entry.id_item === detail.id_item);
        if (!item || item.status === "Deleted") return;
        item.quantity = Math.max(0, Number(item.quantity) - Number(detail.quantity));
        if (item.quantity === 0) item.status = "Unavailable";
        item.updated_at = new Date().toISOString();
      });
      return;
    }

    borrowing.stock_deducted = false;
  });
}

function migrateToV3(database) {
  // Versi 3 memastikan saat pengembalian (Returned) stok langsung dikembalikan
  database.borrowings.forEach((borrowing) => {
    if (["Returned", "Validated"].includes(borrowing.status) && borrowing.stock_deducted === true) {
      borrowing.stock_deducted = false;
      database.borrowing_details
        .filter((detail) => detail.id_borrowing === borrowing.id_borrowing)
        .forEach((detail) => {
          const item = database.items.find((entry) => entry.id_item === detail.id_item);
          if (!item || item.status === "Deleted") return;
          item.quantity = Number(item.quantity) + Number(detail.quantity);
          if (item.quantity > 0) item.status = "Available";
          item.updated_at = new Date().toISOString();
        });
    }
  });
}

function normalizeDatabase(database) {
  const normalized = database && typeof database === "object" ? database : {};
  normalized.version = Number(normalized.version) || 1;
  COLLECTIONS.forEach((collection) => {
    if (!Array.isArray(normalized[collection])) normalized[collection] = [];
  });
  if (normalized.version < 2) {
    migrateToV2(normalized);
  }
  if (normalized.version < 3) {
    migrateToV3(normalized);
  }
  if (normalized.version < 4) {
    // Versi 4: Reset total data katalog ke 15 barang UKM O-MACO baru dan bersihkan user & transaksi lama
    normalized.items = clone(SEED_DATA.items);
    normalized.users = clone(SEED_DATA.users);
    normalized.borrowings = [];
    normalized.borrowing_details = [];
    normalized.returns = [];
    normalized.notifications = [];
    normalized.email_logs = [];
  }
  if (normalized.version < 5) {
    // Versi 5: Muat ulang seeder lengkap beserta contoh data sanksi (Blacklist, Peringatan, Wajib Ganti Barang)
    return clone(SEED_DATA);
  }
  normalized.version = DATABASE_VERSION;
  return normalized;
}

export function initializeStorage() {
  const raw = readRaw();
  if (!raw) {
    const seeded = clone(SEED_DATA);
    writeRaw(JSON.stringify(seeded));
    return seeded;
  }

  try {
    const database = normalizeDatabase(JSON.parse(raw));
    writeRaw(JSON.stringify(database));
    return clone(database);
  } catch (_error) {
    const seeded = clone(SEED_DATA);
    writeRaw(JSON.stringify(seeded));
    return seeded;
  }
}

export function readDatabase() {
  const raw = readRaw();
  if (!raw) return initializeStorage();
  try {
    return clone(normalizeDatabase(JSON.parse(raw)));
  } catch (_error) {
    return initializeStorage();
  }
}

export function writeDatabase(database) {
  const normalized = normalizeDatabase(clone(database));
  writeRaw(JSON.stringify(normalized));
  window.dispatchEvent(new CustomEvent("incomend:datachange"));
  return clone(normalized);
}

export function transaction(mutator) {
  const database = readDatabase();
  const result = mutator(database);
  writeDatabase(database);
  return clone(result);
}

export function getAll(collection) {
  if (!COLLECTIONS.includes(collection)) throw new Error(`Koleksi ${collection} tidak dikenal.`);
  return readDatabase()[collection];
}

export function getById(collection, id) {
  const idField = ID_FIELDS[collection];
  if (!idField) throw new Error(`Koleksi ${collection} tidak dikenal.`);
  return getAll(collection).find((entry) => entry[idField] === id) || null;
}

export function insert(collection, record) {
  const idField = ID_FIELDS[collection];
  if (!idField) throw new Error(`Koleksi ${collection} tidak dikenal.`);
  return transaction((database) => {
    if (database[collection].some((entry) => entry[idField] === record[idField])) {
      throw new Error("ID data sudah digunakan.");
    }
    database[collection].push(clone(record));
    return record;
  });
}

export function updateById(collection, id, changes) {
  const idField = ID_FIELDS[collection];
  if (!idField) throw new Error(`Koleksi ${collection} tidak dikenal.`);
  return transaction((database) => {
    const index = database[collection].findIndex((entry) => entry[idField] === id);
    if (index < 0) throw new Error("Data tidak ditemukan.");
    database[collection][index] = { ...database[collection][index], ...clone(changes), [idField]: id };
    return database[collection][index];
  });
}

export function createId(prefix) {
  const random = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${random}`;
}

export function resetStorage() {
  const seeded = clone(SEED_DATA);
  writeDatabase(seeded);
  return seeded;
}

initializeStorage();
