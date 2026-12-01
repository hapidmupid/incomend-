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

function addDaysISO(dateText, days) {
  const base = /^\d{4}-\d{2}-\d{2}$/.test(dateText) ? new Date(`${dateText}T00:00:00`) : new Date();
  base.setDate(base.getDate() + days);
  const offset = base.getTimezoneOffset();
  return new Date(base.getTime() - offset * 60_000).toISOString().slice(0, 10);
}

function inferConditionLevel(finalCondition, explicitLevel = null) {
  if (["Baik", "Rusak Ringan", "Rusak Berat"].includes(explicitLevel)) return explicitLevel;
  const text = clean(finalCondition).toLowerCase();
  if (text.includes("rusak berat") || text.includes("tidak layak") || text.includes("hilang")) return "Rusak Berat";
  if (text.includes("rusak ringan") || text.includes("lecet") || text.includes("minor")) return "Rusak Ringan";
  return "Baik";
}

function createSanctionRecord(database, { idAccount, idBorrowing, type, reasonType, condition, detail = null, item = null, note, dueDate = null }) {
  const sanction = {
    id_sanction: createId("SNC"),
    id_account: idAccount,
    id_borrowing: idBorrowing,
    type,
    reason_type: reasonType,
    condition,
    item_id: detail?.id_item || item?.id_item || null,
    item_name: item?.item_name || detail?.item_name || "",
    quantity: Number(detail?.quantity || 0),
    note,
    due_date: dueDate,
    status: "Active",
    created_at: new Date().toISOString(),
    resolved_at: null,
    resolved_by: null,
    resolution_note: null
  };
  database.sanctions.push(sanction);
  return sanction;
}

function applyLateBlacklistInTx(database, borrowing, actualDate = todayISO()) {
  if (!borrowing?.return_date || actualDate <= borrowing.return_date) return null;
  const alreadyBlacklisted = database.sanctions.some((entry) => (
    entry.id_borrowing === borrowing.id_borrowing && entry.type === "Blacklist" && entry.status === "Active"
  ));
  if (alreadyBlacklisted) return null;

  const borrower = database.users.find((entry) => entry.id_account === borrowing.id_account);
  if (borrower) {
    borrower.account_status = "Blacklisted";
    borrower.updated_at = new Date().toISOString();
  }

  const detail = database.borrowing_details.find((entry) => entry.id_borrowing === borrowing.id_borrowing) || null;
  const item = detail ? database.items.find((entry) => entry.id_item === detail.id_item) || null : null;
  return createSanctionRecord(database, {
    idAccount: borrowing.id_account,
    idBorrowing: borrowing.id_borrowing,
    type: "Blacklist",
    reasonType: "Keterlambatan",
    condition: "Terlambat",
    detail,
    item,
    note: `Keterlambatan pengembalian melewati batas tanggal ${borrowing.return_date}. Akun otomatis terkena Blacklist.`
  });
}

function summarizeUserSanctions(database, userId) {
  const user = database.users.find((entry) => entry.id_account === userId);
  const allSanctions = (database.sanctions || [])
    .filter((entry) => entry.id_account === userId)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  const activeBlacklist = allSanctions.filter((entry) => entry.type === "Blacklist" && entry.status === "Active");
  const activeReplacements = allSanctions.filter((entry) => entry.type === "Replacement" && entry.status === "Active");
  const activeWarnings = allSanctions.filter((entry) => entry.type === "Warning" && entry.status === "Active");
  const isBlacklisted = user?.account_status === "Blacklisted" || activeBlacklist.length > 0;
  const isBlocked = isBlacklisted || activeReplacements.length > 0;

  let blockReason = "";
  if (isBlacklisted) {
    blockReason = "Akun Anda berstatus Blacklist akibat keterlambatan pengembalian dan tidak dapat mengajukan peminjaman baru.";
  } else if (activeReplacements.length > 0) {
    const first = activeReplacements[0];
    blockReason = `Anda memiliki kewajiban mengganti ${first.quantity} ${first.item_name || "barang"} akibat kerusakan berat (wajib barang yang sesuai, tidak menggunakan uang).`;
  }

  return {
    accountStatus: isBlacklisted ? "Blacklisted" : "Active",
    isBlacklisted,
    activeBlacklist,
    activeReplacements,
    activeWarnings,
    allSanctions,
    isBlocked,
    blockReason
  };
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
      return_record: database.returns.find((entry) => entry.id_borrowing === borrowing.id_borrowing) || null,
      sanctions: (database.sanctions || []).filter((entry) => entry.id_borrowing === borrowing.id_borrowing)
    }))
    .sort((a, b) => new Date(b.created_at || b.borrowing_date) - new Date(a.created_at || a.borrowing_date));
}

export function getBorrowingsForCurrentUser(options = {}) {
  const user = assertUser();
  return getBorrowingsDetailed({ ...options, userId: user.role === "peminjam" ? user.id_account : options.userId });
}

export function createBorrowing(payload) {
  syncOverdueSanctions();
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

  const sanctionSummary = summarizeUserSanctions(readDatabase(), user.id_account);
  if (sanctionSummary.isBlocked) {
    throw new Error(sanctionSummary.blockReason);
  }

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

    const actualReturnDate = todayISO();
    const returnRecord = {
      id_return: createId("RTN"),
      id_borrowing: id,
      return_date: actualReturnDate,
      condition: returnedCondition,
      status: "Waiting Validation",
      created_at: new Date().toISOString()
    };
    database.returns.push(returnRecord);
    borrowing.status = "Returned";
    borrowing.updated_at = new Date().toISOString();
    releaseBorrowingStock(database, borrowing);
    const lateSanction = applyLateBlacklistInTx(database, borrowing, actualReturnDate);
    return { borrowing, returnRecord, lateSanction };
  });

  if (result.lateSanction) {
    sendEmail({
      idAccount: user.id_account,
      title: "Akun terkena Blacklist (Keterlambatan)",
      message: `Pengembalian peminjaman #${borrowingCode(id)} melewati batas tanggal ${result.borrowing.return_date}. Akun Anda otomatis terkena status Blacklist.`
    });
  }

  sendEmailToRole("sarpras", {
    title: "Pengembalian perlu divalidasi",
    message: `${user.name} mengonfirmasi pengembalian untuk peminjaman #${borrowingCode(id)}.`
  });
  return result;
}

export function validateReturn(id, finalCondition = "", options = {}) {
  assertRole("sarpras");
  const conditionLevel = inferConditionLevel(finalCondition, options.conditionLevel);

  const result = transaction((database) => {
    const borrowing = database.borrowings.find((entry) => entry.id_borrowing === id);
    if (!borrowing) throw new Error("Peminjaman tidak ditemukan.");
    if (borrowing.status !== "Returned") throw new Error("Peminjam belum mengonfirmasi pengembalian.");
    const returnRecord = database.returns.find((entry) => entry.id_borrowing === id);
    if (!returnRecord || returnRecord.status !== "Waiting Validation") throw new Error("Data pengembalian belum siap divalidasi.");

    const condition = clean(finalCondition) || conditionLevel;
    returnRecord.condition = condition;
    returnRecord.condition_level = conditionLevel;
    returnRecord.status = "Validated";
    returnRecord.validated_at = new Date().toISOString();
    releaseBorrowingStock(database, borrowing);

    const detail = database.borrowing_details.find((entry) => entry.id_borrowing === id) || null;
    const item = detail ? database.items.find((entry) => entry.id_item === detail.id_item) || null : null;
    const lateSanction = applyLateBlacklistInTx(database, borrowing, returnRecord.return_date || todayISO());
    let damageSanction = null;

    if (conditionLevel === "Rusak Ringan") {
      damageSanction = createSanctionRecord(database, {
        idAccount: borrowing.id_account,
        idBorrowing: id,
        type: "Warning",
        reasonType: "Kerusakan Ringan",
        condition: conditionLevel,
        detail,
        item,
        note: `Peringatan kerusakan ringan (${condition}). Barang masih dapat digunakan sebagaimana mestinya.`
      });
    } else if (conditionLevel === "Rusak Berat") {
      if (item && detail && item.status !== "Deleted") {
        // Barang rusak berat tidak layak pakai sehingga ditarik dari stok tersedia hingga diganti.
        item.quantity = Math.max(0, Number(item.quantity) - Number(detail.quantity));
        if (item.quantity === 0) item.status = "Unavailable";
        item.updated_at = new Date().toISOString();
      }
      const dueDate = addDaysISO(todayISO(), 7);
      damageSanction = createSanctionRecord(database, {
        idAccount: borrowing.id_account,
        idBorrowing: id,
        type: "Replacement",
        reasonType: "Kerusakan Berat",
        condition: conditionLevel,
        detail,
        item,
        dueDate,
        note: `Kerusakan berat (${condition}). Peminjam wajib mengganti ${detail?.quantity || 1} unit ${item?.item_name || "barang"} yang sesuai dengan yang dipinjam (tidak menggunakan uang) paling lambat ${dueDate}.`
      });
    }

    borrowing.status = "Validated";
    borrowing.updated_at = new Date().toISOString();
    return { borrowing, returnRecord, lateSanction, damageSanction };
  });

  if (result.lateSanction) {
    sendEmail({
      idAccount: result.borrowing.id_account,
      title: "Akun terkena Blacklist (Keterlambatan)",
      message: `Pengembalian peminjaman #${borrowingCode(id)} melewati batas tanggal pengembalian. Akun Anda otomatis terkena status Blacklist.`
    });
  }

  if (result.damageSanction?.type === "Warning") {
    sendEmail({
      idAccount: result.borrowing.id_account,
      title: "Peringatan: Kerusakan Ringan Barang",
      message: `Pada pengembalian #${borrowingCode(id)} ditemukan kerusakan ringan (${result.returnRecord.condition}). Peringatan resmi telah dicatat pada akun Anda.`
    });
  } else if (result.damageSanction?.type === "Replacement") {
    sendEmail({
      idAccount: result.borrowing.id_account,
      title: "Sanksi Wajib Ganti Barang (Kerusakan Berat)",
      message: `Barang pada peminjaman #${borrowingCode(id)} mengalami kerusakan berat dan tidak layak pakai. Anda wajib mengganti dengan barang yang sesuai (${result.damageSanction.quantity} ${result.damageSanction.item_name}) tanpa diganti uang sebelum ${result.damageSanction.due_date}.`
    });
  }

  sendEmail({
    idAccount: result.borrowing.id_account,
    title: "Pengembalian telah divalidasi",
    message: `Pengembalian peminjaman #${borrowingCode(id)} telah divalidasi oleh Sarpras (${conditionLevel}). Terima kasih.`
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

export function syncOverdueSanctions() {
  const snapshot = readDatabase();
  const today = todayISO();
  const pendingOverdue = snapshot.borrowings.filter((borrowing) => (
    borrowing.status === "Approved"
    && borrowing.return_date
    && borrowing.return_date < today
    && !(snapshot.sanctions || []).some((entry) => (
      entry.id_borrowing === borrowing.id_borrowing && entry.type === "Blacklist" && entry.status === "Active"
    ))
  ));
  if (!pendingOverdue.length) return [];

  const created = transaction((database) => {
    const newlyCreated = [];
    database.borrowings.forEach((borrowing) => {
      if (borrowing.status !== "Approved") return;
      const sanction = applyLateBlacklistInTx(database, borrowing, today);
      if (sanction) newlyCreated.push({ sanction, borrowing });
    });
    return newlyCreated;
  });

  created.forEach(({ borrowing }) => {
    sendEmail({
      idAccount: borrowing.id_account,
      title: "Akun terkena Blacklist (Terlambat Mengembalikan)",
      message: `Batas pengembalian peminjaman #${borrowingCode(borrowing.id_borrowing)} (${borrowing.return_date}) telah terlewati. Akun Anda otomatis terkena status Blacklist.`
    });
  });

  return created.map((entry) => entry.sanction);
}

export function getSanctions({ userId = null, activeOnly = false } = {}) {
  return (getAll("sanctions") || [])
    .filter((entry) => !userId || entry.id_account === userId)
    .filter((entry) => !activeOnly || entry.status === "Active")
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

export function getUserSanctionSummary(userId) {
  return summarizeUserSanctions(readDatabase(), userId);
}

export function resolveSanction(sanctionId, resolutionNote = "") {
  const actor = assertUser();
  if (!["sarpras", "ketum"].includes(actor.role)) {
    throw new Error("Hanya Sarpras atau Ketua Umum yang dapat menyelesaikan sanksi.");
  }
  const cleanNote = clean(resolutionNote);

  const result = transaction((database) => {
    const sanction = (database.sanctions || []).find((entry) => entry.id_sanction === sanctionId);
    if (!sanction) throw new Error("Data sanksi tidak ditemukan.");
    if (sanction.status === "Resolved") throw new Error("Sanksi ini sudah diselesaikan sebelumnya.");

    const now = new Date().toISOString();
    sanction.status = "Resolved";
    sanction.resolved_at = now;
    sanction.resolved_by = actor.name;
    sanction.resolution_note = cleanNote || (sanction.type === "Replacement"
      ? "Barang pengganti yang sesuai telah diterima oleh Sarpras."
      : "Sanksi telah diselesaikan.");

    if (sanction.type === "Replacement" && sanction.item_id && sanction.quantity > 0) {
      const item = database.items.find((entry) => entry.id_item === sanction.item_id);
      if (item && item.status !== "Deleted") {
        item.quantity = Number(item.quantity) + Number(sanction.quantity);
        if (item.quantity > 0) item.status = "Available";
        item.updated_at = now;
      }
    }

    if (sanction.type === "Blacklist") {
      const hasOtherBlacklist = database.sanctions.some((entry) => (
        entry.id_account === sanction.id_account && entry.id_sanction !== sanction.id_sanction && entry.type === "Blacklist" && entry.status === "Active"
      ));
      if (!hasOtherBlacklist) {
        const borrower = database.users.find((entry) => entry.id_account === sanction.id_account);
        if (borrower) {
          borrower.account_status = "Active";
          borrower.updated_at = now;
        }
      }
    }

    return sanction;
  });

  sendEmail({
    idAccount: result.id_account,
    title: result.type === "Replacement" ? "Penggantian barang dikonfirmasi" : "Status sanksi diperbarui",
    message: result.type === "Replacement"
      ? `Penggantian ${result.quantity} ${result.item_name} telah dikonfirmasi oleh ${actor.name}. Kewajiban ganti barang Anda telah selesai.`
      : `Sanksi pada akun Anda telah diselesaikan oleh ${actor.name}. ${result.resolution_note}`
  });

  return result;
}

export function liftBorrowerBlacklist(accountId, resolutionNote = "") {
  const actor = assertUser();
  if (!["sarpras", "ketum"].includes(actor.role)) {
    throw new Error("Hanya Sarpras atau Ketua Umum yang dapat memulihkan akun Blacklist.");
  }
  const cleanNote = clean(resolutionNote);
  if (!cleanNote) throw new Error("Catatan pemulihan akun wajib diisi.");

  const result = transaction((database) => {
    const borrower = database.users.find((entry) => entry.id_account === accountId && entry.role === "peminjam");
    if (!borrower) throw new Error("Akun peminjam tidak ditemukan.");

    const now = new Date().toISOString();
    borrower.account_status = "Active";
    borrower.updated_at = now;

    (database.sanctions || []).forEach((entry) => {
      if (entry.id_account === accountId && entry.type === "Blacklist" && entry.status === "Active") {
        entry.status = "Resolved";
        entry.resolved_at = now;
        entry.resolved_by = actor.name;
        entry.resolution_note = cleanNote;
      }
    });

    return borrower;
  });

  sendEmail({
    idAccount: accountId,
    title: "Status Blacklist dicabut",
    message: `Akun Anda telah dipulihkan menjadi Aktif oleh ${actor.name}. Catatan: ${cleanNote}`
  });
  return result;
}
