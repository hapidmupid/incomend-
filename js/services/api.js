import { createId, getAll, readDatabase, transaction, updateById } from "./storage.js";
import { getCurrentUser } from "./auth.js";
import { sendEmail, sendEmailToRole } from "./emailMock.js";
import { isFasilkomInstitution, isValidEmail, isValidUsername, todayISO } from "../utils/validator.js";

function assertUser() {
  const user = getCurrentUser();
  if (!user) throw new Error("Sesi Anda telah berakhir. Silakan masuk kembali.");
  return user;
}

function assertRole(role) {
  const user = assertUser();
  if (user.role !== role) throw new Error("Anda tidak memiliki izin untuk melakukan tindakan ini.");
  return user;
}

function clean(value) {
  return String(value ?? "").trim();
}

function reservedQuantityForItem(database, itemId) {
  return database.borrowing_details.reduce((total, detail) => {
    if (detail.id_item !== itemId) return total;
    const borrowing = database.borrowings.find((entry) => entry.id_borrowing === detail.id_borrowing);
    if (!borrowing?.stock_deducted) return total;
    return total + Number(detail.quantity || 0);
  }, 0);
}

function releaseBorrowingStock(database, borrowing) {
  if (!borrowing.stock_deducted) return;
  borrowing.stock_deducted = false;

  database.borrowing_details
    .filter((detail) => detail.id_borrowing === borrowing.id_borrowing)
    .forEach((detail) => {
      const item = database.items.find((entry) => entry.id_item === detail.id_item);
      if (!item || item.status === "Deleted") return;
      item.quantity = Number(item.quantity) + Number(detail.quantity);
      if (item.quantity > 0) {
        item.status = "Available";
      }
      item.updated_at = new Date().toISOString();
    });
}

function holdBorrowingStock(database, borrowing) {
  if (borrowing.stock_deducted) return;

  const details = database.borrowing_details.filter((detail) => detail.id_borrowing === borrowing.id_borrowing);
  details.forEach((detail) => {
    const item = database.items.find((entry) => entry.id_item === detail.id_item);
    if (!item || item.status === "Deleted") throw new Error("Barang tidak ditemukan.");
    if (Number(detail.quantity) > Number(item.quantity)) throw new Error(`Stok ${item.item_name} tidak mencukupi.`);
  });

  details.forEach((detail) => {
    const item = database.items.find((entry) => entry.id_item === detail.id_item);
    item.quantity = Number(item.quantity) - Number(detail.quantity);
    if (item.quantity === 0) item.status = "Unavailable";
    item.updated_at = new Date().toISOString();
  });
  borrowing.stock_deducted = true;
}

function borrowingCode(id) {
  return id.replace(/^BRW-/, "").slice(-10).toUpperCase();
}

export function getItems({ includeDeleted = false } = {}) {
  return getAll("items")
    .filter((item) => includeDeleted || item.status !== "Deleted")
    .sort((a, b) => a.item_name.localeCompare(b.item_name, "id"));
}

export function createItem(payload) {
  assertRole("sarpras");
  const itemName = clean(payload.item_name);
  const description = clean(payload.description);
  const quantity = Number(payload.quantity);
  const status = payload.status === "Unavailable" ? "Unavailable" : "Available";

  if (!itemName) throw new Error("Nama barang wajib diisi.");
  if (!Number.isInteger(quantity) || quantity < 1) throw new Error("Jumlah barang minimal 1.");
  if (!description) throw new Error("Deskripsi barang wajib diisi.");

  const now = new Date().toISOString();
  const item = {
    id_item: createId("ITEM"),
    item_name: itemName,
    quantity,
    description,
    status,
    created_at: now,
    updated_at: now
  };

  transaction((database) => {
    database.items.push(item);
    return item;
  });
  return item;
}

export function updateItem(id, payload) {
  assertRole("sarpras");
  const itemName = clean(payload.item_name);
  const description = clean(payload.description);
  const quantity = Number(payload.quantity);
  const status = ["Available", "Unavailable"].includes(payload.status) ? payload.status : "Available";

  if (!itemName) throw new Error("Nama barang wajib diisi.");
  if (!Number.isInteger(quantity) || quantity < 0) throw new Error("Jumlah barang minimal 0.");
  if (!description) throw new Error("Deskripsi barang wajib diisi.");

  return transaction((database) => {
    const index = database.items.findIndex((item) => item.id_item === id && item.status !== "Deleted");
    if (index < 0) throw new Error("Barang tidak ditemukan.");

    const updated = {
      ...database.items[index],
      item_name: itemName,
      quantity,
      description,
      status: quantity > 0 ? status : "Unavailable",
      updated_at: new Date().toISOString()
    };
    database.items[index] = updated;
    return updated;
  });
}

export function toggleItemStatus(id) {
  assertRole("sarpras");
  const database = readDatabase();
  const item = database.items.find((entry) => entry.id_item === id && entry.status !== "Deleted");
  if (!item) throw new Error("Barang tidak ditemukan.");
  if (item.status === "Unavailable" && Number(item.quantity) < 1) {
    throw new Error("Stok barang habis sehingga belum dapat dibuat tersedia.");
  }
  return updateById("items", id, {
    status: item.status === "Available" ? "Unavailable" : "Available",
    updated_at: new Date().toISOString()
  });
}

export function softDeleteItem(id) {
  assertRole("sarpras");
  const database = readDatabase();
  const item = database.items.find((entry) => entry.id_item === id && entry.status !== "Deleted");
  if (!item) throw new Error("Barang tidak ditemukan.");

  const activeStatuses = ["Pending", "Approved", "Returned"];
  const isInActiveBorrowing = database.borrowing_details.some((detail) => (
    detail.id_item === id && activeStatuses.includes(database.borrowings.find((borrowing) => borrowing.id_borrowing === detail.id_borrowing)?.status)
  ));
  if (isInActiveBorrowing) throw new Error("Barang masih terkait peminjaman aktif dan belum dapat dihapus.");

  return updateById("items", id, { status: "Deleted", updated_at: new Date().toISOString() });
}

export function getBorrowingsDetailed({ userId = null, statuses = null } = {}) {
  const database = readDatabase();
  return database.borrowings
    .filter((borrowing) => !userId || borrowing.id_account === userId)
    .filter((borrowing) => !statuses || statuses.includes(borrowing.status))
    .map((borrowing) => ({
      ...borrowing,
      borrower: database.users.find((user) => user.id_account === borrowing.id_account) || null,
      details: database.borrowing_details
        .filter((detail) => detail.id_borrowing === borrowing.id_borrowing)
        .map((detail) => ({
          ...detail,
          item: database.items.find((item) => item.id_item === detail.id_item) || null
        })),
      return_record: database.returns.find((entry) => entry.id_borrowing === borrowing.id_borrowing) || null
    }))
    .sort((a, b) => new Date(b.created_at || b.borrowing_date) - new Date(a.created_at || a.borrowing_date));
}

export function getBorrowingsForCurrentUser(options = {}) {
  const user = assertUser();
  return getBorrowingsDetailed({ ...options, userId: user.role === "peminjam" ? user.id_account : options.userId });
}

export function createBorrowing(payload) {
  const user = assertRole("peminjam");
  const itemId = clean(payload.id_item);
  const quantity = Number(payload.quantity);
  const borrowingDate = clean(payload.borrowing_date);
  const returnDate = clean(payload.return_date);
  const institutionName = clean(payload.institution_name) || clean(user.organization_name);
  const organizationName = clean(payload.organization_name);
  const purpose = clean(payload.purpose) || "Keperluan kegiatan UKM Olahraga MACO";
  const nim = clean(payload.nim) || clean(user.nim) || "232410101050";
  const phone = clean(payload.phone) || clean(user.phone) || "081234567890";

  if (!itemId) throw new Error("Barang wajib dipilih.");
  if (!borrowingDate || !returnDate) throw new Error("Tanggal pinjam dan kembali wajib diisi.");
  if (!institutionName) throw new Error("Instansi/fakultas wajib diisi.");
  if (!isFasilkomInstitution(institutionName) && !organizationName) {
    throw new Error("Peminjam dari fakultas/instansi di luar FASILKOM wajib mengisi nama organisasi.");
  }
  if (borrowingDate < todayISO()) throw new Error("Tanggal pinjam tidak boleh sebelum hari ini.");
  if (returnDate < borrowingDate) throw new Error("Tanggal kembali harus sama atau setelah tanggal pinjam.");

  const result = transaction((database) => {
    const item = database.items.find((entry) => entry.id_item === itemId && entry.status !== "Deleted");
    if (!item) throw new Error("Barang tidak ditemukan.");
    if (item.status !== "Available" || Number(item.quantity) <= 0) throw new Error("Barang sedang tidak tersedia untuk dipinjam.");
    if (!Number.isInteger(quantity) || quantity < 1) throw new Error("Jumlah minimal 1 barang.");
    if (quantity > Number(item.quantity)) throw new Error(`Jumlah tidak boleh melebihi stok (${item.quantity}).`);

    const idBorrowing = createId("BRW");
    const now = new Date().toISOString();
    const borrowing = {
      id_borrowing: idBorrowing,
      id_account: user.id_account,
      institution_name: institutionName,
      organization_name: organizationName,
      borrowing_date: borrowingDate,
      return_date: returnDate,
      purpose,
      nim,
      phone,
      status: "Pending",
      stock_deducted: true,
      file_pdf: null,
      reason: null,
      created_at: now,
      updated_at: now
    };
    const detail = {
      id_detail: createId("DTL"),
      id_borrowing: idBorrowing,
      id_item: itemId,
      quantity
    };
    database.borrowings.push(borrowing);
    database.borrowing_details.push(detail);

    item.quantity = Number(item.quantity) - quantity;
    if (item.quantity === 0) item.status = "Unavailable";
    item.updated_at = now;

    return { ...borrowing, detail, item };
  });

  return result;
}

export function cancelBorrowing(id, reason) {
  const user = assertRole("peminjam");
  const cancellationReason = clean(reason);
  if (!cancellationReason) throw new Error("Alasan pembatalan wajib diisi.");

  const result = transaction((database) => {
    const borrowing = database.borrowings.find((entry) => entry.id_borrowing === id);
    if (!borrowing || borrowing.id_account !== user.id_account) throw new Error("Peminjaman tidak ditemukan.");
    if (borrowing.status !== "Pending") throw new Error("Hanya pengajuan yang masih menunggu yang dapat dibatalkan.");
    releaseBorrowingStock(database, borrowing);
    borrowing.status = "Cancelled";
    borrowing.reason = cancellationReason;
    borrowing.updated_at = new Date().toISOString();
    return borrowing;
  });

  sendEmailToRole("ketum", {
    title: "Pengajuan dibatalkan",
    message: `${user.name} membatalkan pengajuan #${borrowingCode(id)}. Alasan: ${cancellationReason}`
  });
  return result;
}

export function reviewBorrowing(id, decision, reason = "") {
  assertRole("ketum");
  if (!["Approved", "Rejected"].includes(decision)) throw new Error("Keputusan tidak valid.");
  const rejectionReason = clean(reason);
  if (decision === "Rejected" && !rejectionReason) throw new Error("Alasan penolakan wajib diisi.");

  const result = transaction((database) => {
    const borrowing = database.borrowings.find((entry) => entry.id_borrowing === id);
    if (!borrowing) throw new Error("Pengajuan tidak ditemukan.");
    if (borrowing.status !== "Pending") throw new Error("Pengajuan ini sudah diproses sebelumnya.");

    const details = database.borrowing_details.filter((detail) => detail.id_borrowing === id);
    if (!details.length) throw new Error("Detail barang pada pengajuan tidak ditemukan.");

    if (decision === "Approved") {
      // Stok sudah dipotong sejak pengajuan dibuat; cukup pastikan data masih konsisten.
      holdBorrowingStock(database, borrowing);
      borrowing.file_pdf = `pages/shared/surat-peminjaman.html?id=${encodeURIComponent(id)}`;
      borrowing.reason = null;
    } else {
      releaseBorrowingStock(database, borrowing);
      borrowing.reason = rejectionReason;
    }

    borrowing.status = decision;
    borrowing.updated_at = new Date().toISOString();
    return { borrowing, borrower: database.users.find((entry) => entry.id_account === borrowing.id_account) };
  });

  const approved = decision === "Approved";
  sendEmail({
    idAccount: result.borrowing.id_account,
    title: approved ? "Pengajuan disetujui" : "Pengajuan ditolak",
    message: approved
      ? `Pengajuan #${borrowingCode(id)} telah disetujui. Surat peminjaman kini dapat dicetak.`
      : `Pengajuan #${borrowingCode(id)} ditolak. Alasan: ${rejectionReason}`
  });
  return result.borrowing;
}

export function confirmReturn(id, condition) {
  const user = assertRole("peminjam");
  const returnedCondition = clean(condition);
  if (!returnedCondition) throw new Error("Kondisi barang saat dikembalikan wajib diisi.");

  const result = transaction((database) => {
    const borrowing = database.borrowings.find((entry) => entry.id_borrowing === id);
    if (!borrowing || borrowing.id_account !== user.id_account) throw new Error("Peminjaman tidak ditemukan.");
    if (borrowing.status !== "Approved") throw new Error("Pengembalian hanya dapat dikonfirmasi untuk peminjaman yang disetujui.");
    if (database.returns.some((entry) => entry.id_borrowing === id)) throw new Error("Pengembalian sudah dikonfirmasi sebelumnya.");

    const returnRecord = {
      id_return: createId("RTN"),
      id_borrowing: id,
      return_date: todayISO(),
      condition: returnedCondition,
      status: "Waiting Validation",
      created_at: new Date().toISOString()
    };
    database.returns.push(returnRecord);
    borrowing.status = "Returned";
    borrowing.updated_at = new Date().toISOString();
    releaseBorrowingStock(database, borrowing);
    return { borrowing, returnRecord };
  });

  sendEmailToRole("sarpras", {
    title: "Pengembalian perlu divalidasi",
    message: `${user.name} mengonfirmasi pengembalian untuk peminjaman #${borrowingCode(id)}.`
  });
  return result;
}

export function validateReturn(id, finalCondition = "") {
  assertRole("sarpras");
  const result = transaction((database) => {
    const borrowing = database.borrowings.find((entry) => entry.id_borrowing === id);
    if (!borrowing) throw new Error("Peminjaman tidak ditemukan.");
    if (borrowing.status !== "Returned") throw new Error("Peminjam belum mengonfirmasi pengembalian.");
    const returnRecord = database.returns.find((entry) => entry.id_borrowing === id);
    if (!returnRecord || returnRecord.status !== "Waiting Validation") throw new Error("Data pengembalian belum siap divalidasi.");

    const condition = clean(finalCondition);
    if (condition) returnRecord.condition = condition;
    returnRecord.status = "Validated";
    returnRecord.validated_at = new Date().toISOString();
    releaseBorrowingStock(database, borrowing);
    borrowing.status = "Validated";
    borrowing.updated_at = new Date().toISOString();
    return { borrowing, returnRecord };
  });

  sendEmail({
    idAccount: result.borrowing.id_account,
    title: "Pengembalian telah divalidasi",
    message: `Pengembalian peminjaman #${borrowingCode(id)} telah divalidasi oleh Sarpras. Terima kasih.`
  });
  return result;
}

export function getUsersByRole(role) {
  assertUser();
  return getAll("users")
    .filter((user) => user.role === role)
    .sort((a, b) => a.name.localeCompare(b.name, "id"));
}

function ensureUniqueAccount({ username, email }, ignoredId) {
  const users = getAll("users");
  if (users.some((entry) => entry.id_account !== ignoredId && entry.username.toLowerCase() === username.toLowerCase())) {
    throw new Error("Username sudah digunakan akun lain.");
  }
  if (users.some((entry) => entry.id_account !== ignoredId && entry.email.toLowerCase() === email.toLowerCase())) {
    throw new Error("Email sudah digunakan akun lain.");
  }
}

function accountChanges(payload, current) {
  const name = clean(payload.name);
  const username = clean(payload.username);
  const email = clean(payload.email).toLowerCase();
  const organizationName = clean(payload.organization_name);
  const password = clean(payload.password);
  if (!name || !username || !email) throw new Error("Nama, username, dan email wajib diisi.");
  if (!isValidUsername(username)) throw new Error("Format username belum benar.");
  if (!isValidEmail(email)) throw new Error("Format email belum benar.");
  if (password && password.length < 6) throw new Error("Kata sandi minimal 6 karakter.");
  ensureUniqueAccount({ username, email }, current.id_account);
  return {
    name,
    username,
    email,
    organization_name: organizationName || current.organization_name || "",
    ...(password ? { password } : {}),
    updated_at: new Date().toISOString()
  };
}

export function updateOwnProfile(payload) {
  const user = assertUser();
  const changes = accountChanges(payload, user);
  return updateById("users", user.id_account, changes);
}

export function updateSarprasAccount(id, payload) {
  assertRole("ketum");
  const target = getAll("users").find((user) => user.id_account === id && user.role === "sarpras");
  if (!target) throw new Error("Akun Sarpras tidak ditemukan.");
  const changes = accountChanges(payload, target);
  return updateById("users", id, changes);
}

export function saveBorrowerSignature(borrowingId, signatureDataUrl) {
  const user = assertUser();
  const cleanSignature = String(signatureDataUrl || "").trim();
  if (!cleanSignature) throw new Error("Data tanda tangan tidak valid.");
  if (!cleanSignature.startsWith("data:image/")) throw new Error("Format tanda tangan tidak valid.");

  return transaction((database) => {
    const borrowing = database.borrowings.find((entry) => entry.id_borrowing === borrowingId);
    if (!borrowing) throw new Error("Peminjaman tidak ditemukan.");
    if (borrowing.id_account !== user.id_account) throw new Error("Anda hanya dapat menandatangani surat Anda sendiri.");
    if (!["Approved", "Returned", "Validated"].includes(borrowing.status)) {
      throw new Error("Surat belum dapat ditandatangani.");
    }
    borrowing.signature_data = cleanSignature;
    borrowing.signature_at = new Date().toISOString();
    borrowing.updated_at = new Date().toISOString();
    return borrowing;
  });
}

export function getNotifications() {
  const user = assertUser();
  return getAll("notifications")
    .filter((notification) => notification.id_account === user.id_account)
    .sort((a, b) => new Date(b.date) - new Date(a.date));
}

export function markNotificationRead(id) {
  const user = assertUser();
  const notification = getAll("notifications").find((entry) => entry.id_notification === id);
  if (!notification || notification.id_account !== user.id_account) throw new Error("Notifikasi tidak ditemukan.");
  return updateById("notifications", id, { status: "Dibaca" });
}

export function markAllNotificationsRead() {
  const user = assertUser();
  return transaction((database) => {
    let count = 0;
    database.notifications.forEach((notification) => {
      if (notification.id_account === user.id_account && notification.status !== "Dibaca") {
        notification.status = "Dibaca";
        count += 1;
      }
    });
    return count;
  });
}
