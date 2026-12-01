import { createId, getAll, getById, insert, updateById } from "./storage.js";
import { isValidEmail, isValidPassword, isValidUsername } from "../utils/validator.js";

const SESSION_KEY = "incomend_session";
const FLASH_KEY = "incomend_flash";
const APP_ROOT = new URL("../../", import.meta.url);

function setSessionValue(value) {
  try {
    if (value) window.localStorage.setItem(SESSION_KEY, JSON.stringify(value));
    else window.localStorage.removeItem(SESSION_KEY);
  } catch (_error) {
    if (value) window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(value));
    else window.sessionStorage.removeItem(SESSION_KEY);
  }
}

function getSessionValue() {
  let raw = null;
  try {
    raw = window.localStorage.getItem(SESSION_KEY);
  } catch (_error) {
    raw = window.sessionStorage.getItem(SESSION_KEY);
  }
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch (_error) {
    return null;
  }
}

export function urlFor(path) {
  return new URL(path, APP_ROOT).href;
}

export function dashboardPath(role) {
  const safeRole = ["peminjam", "ketum", "sarpras"].includes(role) ? role : "peminjam";
  return `pages/${safeRole}/dashboard.html`;
}

export function dashboardUrl(role) {
  return urlFor(dashboardPath(role));
}

export function setFlash(message, type = "success") {
  const payload = JSON.stringify({ message, type });
  try {
    window.sessionStorage.setItem(FLASH_KEY, payload);
  } catch (_error) {
    // Flash messages are a progressive enhancement.
  }
}

export function consumeFlash() {
  try {
    const raw = window.sessionStorage.getItem(FLASH_KEY);
    window.sessionStorage.removeItem(FLASH_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (_error) {
    return null;
  }
}

export function login(identifier, password) {
  const identity = String(identifier || "").trim().toLowerCase();
  if (!identity) throw new Error("Username atau email wajib diisi.");
  if (!password) throw new Error("Kata sandi wajib diisi.");

  const user = getAll("users").find((entry) => (
    entry.username.toLowerCase() === identity || entry.email.toLowerCase() === identity
  ));

  if (!user || user.password !== password) throw new Error("Username/email atau kata sandi salah.");
  setSessionValue({ id_account: user.id_account, signed_in_at: new Date().toISOString() });
  return user;
}

export function register(payload) {
  const name = String(payload.name || "").trim();
  const username = String(payload.username || "").trim();
  const email = String(payload.email || "").trim().toLowerCase();
  const password = String(payload.password || "");
  const organizationName = String(payload.organization_name || "").trim();

  if (!name || !username || !email || !password || !organizationName) throw new Error("Semua data wajib diisi.");
  if (!isValidUsername(username)) throw new Error("Format username belum benar.");
  if (!isValidEmail(email)) throw new Error("Format email belum benar.");
  if (!isValidPassword(password)) throw new Error("Kata sandi minimal 6 karakter.");

  const users = getAll("users");
  if (users.some((entry) => entry.username.toLowerCase() === username.toLowerCase())) {
    throw new Error("Username sudah digunakan.");
  }
  if (users.some((entry) => entry.email.toLowerCase() === email)) throw new Error("Email sudah terdaftar.");

  const user = {
    id_account: createId("ACC"),
    name,
    username,
    email,
    password,
    role: "peminjam",
    organization_name: organizationName,
    account_status: "Active",
    created_at: new Date().toISOString()
  };
  insert("users", user);
  setSessionValue({ id_account: user.id_account, signed_in_at: new Date().toISOString() });
  return user;
}

export function getCurrentUser() {
  const session = getSessionValue();
  if (!session?.id_account) return null;
  const user = getById("users", session.id_account);
  if (!user) {
    setSessionValue(null);
    return null;
  }
  return user;
}

export function requireAuth(expectedRole = null) {
  const user = getCurrentUser();
  if (!user) {
    setFlash("Silakan masuk untuk melanjutkan.", "warning");
    window.location.replace(urlFor("login.html"));
    return null;
  }

  if (expectedRole && expectedRole !== "any" && user.role !== expectedRole) {
    setFlash("Anda tidak memiliki akses ke halaman tersebut.", "error");
    window.location.replace(dashboardUrl(user.role));
    return null;
  }
  return user;
}

export function updateSessionUser(changes) {
  const user = getCurrentUser();
  if (!user) throw new Error("Sesi tidak ditemukan.");
  return updateById("users", user.id_account, changes);
}

export function logout() {
  setSessionValue(null);
}
