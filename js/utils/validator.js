export function isEmpty(value) {
  return value === null || value === undefined || String(value).trim() === "";
}

export function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(String(value).trim());
}

export function isValidUsername(value) {
  return /^[a-zA-Z0-9._-]{3,24}$/.test(String(value).trim());
}

export function isValidPassword(value) {
  return String(value).length >= 6;
}

export function todayISO() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60_000).toISOString().slice(0, 10);
}

export function isFasilkomInstitution(institution) {
  const text = String(institution || "").toLowerCase().trim();
  return text.includes("fasilkom") || text.includes("ilmu komputer");
}

export function validateDateRange(borrowingDate, returnDate) {
  if (isEmpty(borrowingDate)) return { borrowing_date: "Tanggal pinjam wajib diisi." };
  if (isEmpty(returnDate)) return { return_date: "Tanggal kembali wajib diisi." };

  const errors = {};
  if (borrowingDate < todayISO()) errors.borrowing_date = "Tanggal pinjam tidak boleh sebelum hari ini.";
  if (returnDate < borrowingDate) errors.return_date = "Tanggal kembali harus sama atau setelah tanggal pinjam.";
  return errors;
}

export function validateQuantity(value, stock) {
  if (isEmpty(value)) return "Jumlah barang wajib diisi.";
  const quantity = Number(value);
  if (!Number.isInteger(quantity) || quantity < 1) return "Jumlah minimal 1 barang.";
  if (quantity > Number(stock)) return `Jumlah tidak boleh melebihi stok (${stock}).`;
  return "";
}

export function validateAccount(values, { passwordRequired = false } = {}) {
  const errors = {};

  if (isEmpty(values.name)) errors.name = "Nama lengkap wajib diisi.";
  if (isEmpty(values.username)) errors.username = "Username wajib diisi.";
  else if (!isValidUsername(values.username)) errors.username = "Gunakan 3–24 karakter: huruf, angka, titik, garis bawah, atau strip.";

  if (isEmpty(values.email)) errors.email = "Email wajib diisi.";
  else if (!isValidEmail(values.email)) errors.email = "Format email belum benar.";

  if (passwordRequired && isEmpty(values.password)) errors.password = "Kata sandi wajib diisi.";
  else if (!isEmpty(values.password) && !isValidPassword(values.password)) errors.password = "Kata sandi minimal 6 karakter.";

  if (values.confirm_password !== undefined) {
    if (isEmpty(values.confirm_password)) errors.confirm_password = "Konfirmasi kata sandi wajib diisi.";
    else if (values.password !== values.confirm_password) errors.confirm_password = "Konfirmasi kata sandi tidak sama.";
  }

  if (values.organization_name !== undefined && isEmpty(values.organization_name)) {
    errors.organization_name = "Nama organisasi/instansi wajib diisi.";
  }

  return errors;
}

export function formValues(form) {
  return Object.fromEntries(new FormData(form).entries());
}
