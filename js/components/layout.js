import { consumeFlash, dashboardPath, getCurrentUser, logout, requireAuth, urlFor } from "../services/auth.js";
import { getNotifications, syncOverdueSanctions } from "../services/api.js";
import { confirmDialog, escapeAttribute, escapeHTML, icon, initials, showToast } from "../utils/ui.js";
import { checkSOPAcceptance, openSOPModal } from "../services/sop.js";

const ROLE_LABELS = Object.freeze({
  peminjam: "Peminjam",
  ketum: "Ketua Umum",
  sarpras: "Sarpras"
});

const MENU_MAP = Object.freeze({
  peminjam: [
    { key: "dashboard", label: "Beranda", icon: "home", path: "pages/peminjam/dashboard.html", bottom: true },
    { key: "catalog", label: "Katalog Barang", shortLabel: "Katalog", icon: "catalog", path: "pages/peminjam/katalog.html", bottom: true },
    { key: "borrowings", label: "Peminjaman Saya", shortLabel: "Pinjaman", icon: "clipboard", path: "pages/peminjam/peminjaman.html", bottom: true },
    { key: "history", label: "Riwayat", icon: "history", path: "pages/peminjam/riwayat.html", bottom: true },
    { key: "profile", label: "Profil", icon: "user", path: "pages/peminjam/profil.html", bottom: true }
  ],
  ketum: [
    { key: "dashboard", label: "Beranda", icon: "home", path: "pages/ketum/dashboard.html", bottom: true },
    { key: "submissions", label: "Pengajuan Peminjaman", shortLabel: "Pengajuan", icon: "clipboard", path: "pages/ketum/pengajuan.html", bottom: true },
    { key: "catalog", label: "Katalog Barang", shortLabel: "Katalog", icon: "catalog", path: "pages/ketum/katalog.html", bottom: true },
    { key: "sarpras-accounts", label: "Kelola Sarpras", icon: "shield", path: "pages/ketum/akun-sarpras.html" },
    { key: "borrower-accounts", label: "Data Peminjam", shortLabel: "Peminjam", icon: "users", path: "pages/ketum/akun-peminjam.html", bottom: true },
    { key: "history", label: "Riwayat", icon: "history", path: "pages/ketum/riwayat.html" },
    { key: "profile", label: "Profil", icon: "user", path: "pages/ketum/profil.html", bottom: true }
  ],
  sarpras: [
    { key: "dashboard", label: "Beranda", icon: "home", path: "pages/sarpras/dashboard.html", bottom: true },
    { key: "catalog", label: "Kelola Katalog", shortLabel: "Katalog", icon: "catalog", path: "pages/sarpras/katalog.html", bottom: true },
    { key: "reports", label: "Laporan & Validasi", shortLabel: "Validasi", icon: "chart", path: "pages/sarpras/laporan.html", bottom: true },
    { key: "borrower-accounts", label: "Data Peminjam", shortLabel: "Peminjam", icon: "users", path: "pages/sarpras/akun-peminjam.html", bottom: true },
    { key: "history", label: "Riwayat", icon: "history", path: "pages/sarpras/riwayat.html" },
    { key: "profile", label: "Profil", icon: "user", path: "pages/sarpras/profil.html", bottom: true }
  ]
});

function menuMarkup(items, active) {
  return items.map((item) => `
    <a class="nav-link${active === item.key ? " active" : ""}" href="${escapeAttribute(urlFor(item.path))}"${active === item.key ? ' aria-current="page"' : ""}>
      ${icon(item.icon)}<span>${escapeHTML(item.label)}</span>
    </a>`).join("");
}

function bottomNavMarkup(items, active) {
  const bottomItems = items.filter((item) => item.bottom).slice(0, 5);
  return `<nav class="bottom-nav" aria-label="Navigasi seluler" style="--nav-count:${bottomItems.length}">
    ${bottomItems.map((item) => `
      <a class="bottom-nav-link${active === item.key ? " active" : ""}" href="${escapeAttribute(urlFor(item.path))}"${active === item.key ? ' aria-current="page"' : ""}>
        ${icon(item.icon)}<span>${escapeHTML(item.shortLabel || item.label)}</span>
      </a>`).join("")}
  </nav>`;
}

function shellMarkup(user, { title, active }) {
  const menu = MENU_MAP[user.role] || MENU_MAP.peminjam;
  const roleLabel = ROLE_LABELS[user.role] || user.role;
  return `
    <div class="app-layout">
      <aside class="sidebar" id="app-sidebar" aria-label="Navigasi utama">
        <a class="sidebar-brand" href="${escapeAttribute(urlFor(dashboardPath(user.role)))}">
          <span class="brand-mark">${icon("logo")}</span>
          <span class="brand-copy"><strong>Incomend</strong><span>Inventory & Lending</span></span>
        </a>
        <div class="sidebar-role"><span class="badge badge-role">${escapeHTML(roleLabel)}</span></div>
        <p class="nav-section-label">Menu Utama</p>
        <nav class="sidebar-nav">${menuMarkup(menu, active)}</nav>
        <div class="nav-spacer"></div>
        <p class="nav-section-label">Lainnya</p>
        <nav class="sidebar-nav sidebar-nav-extra">
          <button class="nav-link" type="button" data-open-sop>${icon("file")}<span>SOP &amp; Ketentuan</span></button>
        </nav>
        <div class="sidebar-footer">
          <div class="sidebar-user">
            <span class="sidebar-avatar">${escapeHTML(initials(user.name))}</span>
            <span class="sidebar-user-copy"><strong>${escapeHTML(user.name)}</strong><span>${escapeHTML(user.email)}</span></span>
          </div>
          <button class="nav-link" type="button" data-logout>${icon("logout")}<span>Keluar</span></button>
        </div>
      </aside>
      <div class="drawer-overlay" data-drawer-overlay></div>
      <div class="app-main">
        <header class="topbar">
          <button class="btn btn-secondary btn-icon mobile-menu-button" type="button" data-menu-toggle aria-label="Buka menu" aria-controls="app-sidebar">${icon("menu")}</button>
          <h1 class="topbar-title">${escapeHTML(title)}</h1>
          <form class="topbar-search" data-global-search role="search">
            ${icon("search")}
            <label class="sr-only" for="global-search">Cari barang</label>
            <input id="global-search" name="q" type="search" placeholder="Cari barang..." autocomplete="off">
          </form>
          <a class="notification-button${active === "notifications" ? " active" : ""}" href="${escapeAttribute(urlFor("pages/shared/notifikasi.html"))}" aria-label="Lihat notifikasi"${active === "notifications" ? ' aria-current="page"' : ""}>
            ${icon("bell")}<span class="notification-count hidden" data-notification-count>0</span>
          </a>
        </header>
        <main class="page-container" id="page-content"></main>
      </div>
      ${bottomNavMarkup(menu, active)}
    </div>
    <div class="toast-region" aria-live="polite"></div>`;
}

function bindShell(user) {
  const sidebar = document.querySelector("#app-sidebar");
  const overlay = document.querySelector("[data-drawer-overlay]");
  const closeDrawer = () => {
    sidebar?.classList.remove("open");
    overlay?.classList.remove("open");
  };

  document.querySelector("[data-menu-toggle]")?.addEventListener("click", () => {
    sidebar?.classList.toggle("open");
    overlay?.classList.toggle("open");
  });
  overlay?.addEventListener("click", closeDrawer);
  sidebar?.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeDrawer));

  document.querySelector("[data-global-search]")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const query = new FormData(event.currentTarget).get("q")?.toString().trim() || "";
    const destination = new URL(urlFor(`pages/${user.role}/katalog.html`));
    if (query) destination.searchParams.set("q", query);
    window.location.href = destination.href;
  });

  document.querySelector("[data-logout]")?.addEventListener("click", async () => {
    const confirmed = await confirmDialog({
      title: "Keluar dari Incomend?",
      message: "Sesi aktif Anda akan diakhiri. Anda dapat masuk kembali kapan saja.",
      confirmText: "Yakin, keluar",
      danger: true
    });
    if (!confirmed) return;
    logout();
    window.location.href = urlFor("login.html");
  });

  document.querySelector("[data-open-sop]")?.addEventListener("click", () => {
    openSOPModal();
  });
}

export function updateNotificationCount() {
  const badge = document.querySelector("[data-notification-count]");
  if (!badge || !getCurrentUser()) return;
  const unread = getNotifications().filter((notification) => notification.status !== "Dibaca").length;
  badge.textContent = unread > 9 ? "9+" : String(unread);
  badge.classList.toggle("hidden", unread === 0);
}

export function initLayout({ title, active, expectedRole = null }) {
  const role = expectedRole || document.body.dataset.role || null;
  const user = requireAuth(role);
  if (!user) return null;

  document.title = `${title} · Incomend`;
  syncOverdueSanctions();
  const root = document.querySelector("#app") || document.body;
  root.innerHTML = shellMarkup(user, { title, active });
  bindShell(user);
  updateNotificationCount();

  const flash = consumeFlash();
  if (flash?.message) window.setTimeout(() => showToast(flash.message, flash.type), 80);

  window.addEventListener("incomend:datachange", updateNotificationCount);
  window.addEventListener("storage", updateNotificationCount);

  /* Show SOP if peminjam hasn't accepted yet */
  checkSOPAcceptance();

  return { user, content: document.querySelector("#page-content") };
}

export function pageHeading(title, description, action = "") {
  return `<header class="page-heading"><div><h1>${escapeHTML(title)}</h1><p>${escapeHTML(description)}</p></div>${action}</header>`;
}

export function roleLabel(role) {
  return ROLE_LABELS[role] || role;
}
