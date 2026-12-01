import { initLayout } from "../components/layout.js";
import { getBorrowingsDetailed, getItems, getUserSanctionSummary, getUsersByRole } from "../services/api.js";
import { urlFor } from "../services/auth.js";
import { borrowingNumber, escapeAttribute, escapeHTML, formatDate, icon, sanctionBannerHTML, statusBadge } from "../utils/ui.js";

const role = document.body.dataset.role;
const layout = initLayout({ title: "Beranda", active: "dashboard", expectedRole: role });

if (layout) {
  const { user, content } = layout;
  const items = getItems();
  const allBorrowings = getBorrowingsDetailed();
  const ownBorrowings = allBorrowings.filter((borrowing) => borrowing.id_account === user.id_account);

  const greeting = (() => {
    const hour = new Date().getHours();
    if (hour < 11) return "Selamat pagi";
    if (hour < 15) return "Selamat siang";
    if (hour < 18) return "Selamat sore";
    return "Selamat malam";
  })();

  const statCard = (label, value, hint, iconName) => `
    <article class="card stat-card">
      <div><p class="stat-label">${escapeHTML(label)}</p><p class="stat-value">${escapeHTML(value)}</p><p class="stat-hint">${escapeHTML(hint)}</p></div>
      <span class="stat-icon">${icon(iconName)}</span>
    </article>`;

  const borrowingRows = (borrowings, actionHref = "") => borrowings.map((borrowing) => {
    const firstDetail = borrowing.details[0];
    return `<tr>
      <td><div class="table-primary">${escapeHTML(borrowingNumber(borrowing.id_borrowing))}</div><div class="table-secondary">${escapeHTML(borrowing.borrower?.name || user.name)}</div></td>
      <td><div class="table-primary">${escapeHTML(firstDetail?.item?.item_name || "Barang tidak tersedia")}</div><div class="table-secondary">${firstDetail?.quantity || 0} barang</div></td>
      <td>${formatDate(borrowing.borrowing_date, { short: true })}</td>
      <td>${statusBadge(borrowing.status)}</td>
      ${actionHref ? `<td><a class="btn btn-secondary btn-sm" href="${escapeAttribute(actionHref)}">Lihat</a></td>` : ""}
    </tr>`;
  }).join("");

  const tableCard = (title, description, borrowings, href, emptyText) => `
    <section class="card">
      <div class="card-header">
        <div><h2>${escapeHTML(title)}</h2><p class="text-muted text-sm mb-0">${escapeHTML(description)}</p></div>
        <a class="btn btn-secondary btn-sm" href="${escapeAttribute(href)}">Lihat semua ${icon("arrowRight")}</a>
      </div>
      ${borrowings.length ? `<div class="table-responsive"><table class="data-table">
        <thead><tr><th>ID</th><th>Barang</th><th>Tanggal</th><th>Status</th><th>Aksi</th></tr></thead>
        <tbody>${borrowingRows(borrowings, href)}</tbody>
      </table></div>` : `<div class="empty-state" style="min-height:230px"><div class="empty-state-inner"><div class="empty-icon">${icon("inbox")}</div><h3>Belum ada data</h3><p>${escapeHTML(emptyText)}</p></div></div>`}
    </section>`;

  function welcomeBanner({ eyebrow, title, message, actionText, actionHref, artIcon }) {
    return `<section class="welcome-banner">
      <div class="welcome-content">
        <span class="welcome-eyebrow">${escapeHTML(eyebrow)}</span>
        <h1>${escapeHTML(title)}</h1>
        <p>${escapeHTML(message)}</p>
        <a class="btn btn-secondary" href="${escapeAttribute(actionHref)}">${escapeHTML(actionText)} ${icon("arrowRight")}</a>
      </div>
      <div class="welcome-art">${icon(artIcon)}</div>
    </section>`;
  }

  if (user.role === "peminjam") {
    const active = ownBorrowings.filter((borrowing) => ["Pending", "Approved", "Returned"].includes(borrowing.status));
    const approved = ownBorrowings.filter((borrowing) => borrowing.status === "Approved");
    const completed = ownBorrowings.filter((borrowing) => borrowing.status === "Validated");
    const availableStock = items.filter((item) => item.status === "Available").reduce((total, item) => total + item.quantity, 0);
    const sanctionSummary = getUserSanctionSummary(user.id_account);
    content.innerHTML = `
      ${sanctionBannerHTML(sanctionSummary)}
      ${welcomeBanner({
        eyebrow: "Portal Peminjam",
        title: `${greeting}, ${user.name.split(" ")[0]}!`,
        message: "Temukan perlengkapan olahraga yang Anda butuhkan dan ajukan peminjaman hanya dalam beberapa langkah.",
        actionText: "Pinjam Barang",
        actionHref: urlFor("pages/peminjam/katalog.html"),
        artIcon: "catalog"
      })}
      <section class="stat-grid" style="margin-bottom:20px">
        ${statCard("Peminjaman aktif", active.length, "Menunggu, disetujui, atau dikembalikan", "clipboard")}
        ${statCard("Siap digunakan", approved.length, "Pengajuan yang telah disetujui", "checkCircle")}
        ${statCard("Stok tersedia", availableStock, `${items.filter((item) => item.status === "Available").length} jenis barang`, "package")}
      </section>
      ${tableCard("Aktivitas Terbaru", "Pantau perkembangan pengajuan Anda.", ownBorrowings.slice(0, 5), urlFor("pages/peminjam/peminjaman.html"), "Belum ada pengajuan. Pilih barang dari katalog untuk memulai.")}
      ${completed.length ? `<p class="text-muted text-sm" style="margin-top:14px">Total ${completed.length} peminjaman telah selesai dan tervalidasi.</p>` : ""}`;
  } else if (user.role === "ketum") {
    const pending = allBorrowings.filter((borrowing) => borrowing.status === "Pending");
    const approved = allBorrowings.filter((borrowing) => borrowing.status === "Approved");
    const borrowers = getUsersByRole("peminjam");
    content.innerHTML = `
      ${welcomeBanner({
        eyebrow: "Portal Ketua Umum",
        title: `${greeting}, ${user.name.split(" ")[0]}!`,
        message: pending.length ? `${pending.length} pengajuan menunggu keputusan Anda. Tinjau agar peminjam segera mendapat kepastian.` : "Semua pengajuan sudah tertangani. Inventaris siap dipantau kapan saja.",
        actionText: pending.length ? "Tinjau Pengajuan" : "Lihat Pengajuan",
        actionHref: urlFor("pages/ketum/pengajuan.html"),
        artIcon: "shield"
      })}
      <section class="stat-grid" style="margin-bottom:20px">
        ${statCard("Perlu persetujuan", pending.length, "Pengajuan berstatus menunggu", "clock")}
        ${statCard("Sedang dipinjam", approved.length, "Pengajuan aktif yang disetujui", "clipboard")}
        ${statCard("Akun peminjam", borrowers.length, "Civitas yang terdaftar", "users")}
      </section>
      ${tableCard("Antrean Pengajuan", "Pengajuan terbaru yang perlu ditinjau.", pending.slice(0, 5), urlFor("pages/ketum/pengajuan.html"), "Tidak ada pengajuan yang menunggu persetujuan.")}`;
  } else {
    const available = items.filter((item) => item.status === "Available");
    const unavailable = items.filter((item) => item.status === "Unavailable");
    const returned = allBorrowings.filter((borrowing) => borrowing.status === "Returned");
    const totalStock = available.reduce((total, item) => total + item.quantity, 0);
    content.innerHTML = `
      ${welcomeBanner({
        eyebrow: "Portal Sarana & Prasarana",
        title: `${greeting}, ${user.name.split(" ")[0]}!`,
        message: returned.length ? `${returned.length} pengembalian perlu Anda periksa dan validasi.` : "Kondisi inventaris terkendali. Kelola stok dan status barang dari satu tempat.",
        actionText: returned.length ? "Validasi Pengembalian" : "Kelola Katalog",
        actionHref: urlFor(returned.length ? "pages/sarpras/laporan.html" : "pages/sarpras/katalog.html"),
        artIcon: "package"
      })}
      <section class="stat-grid" style="margin-bottom:20px">
        ${statCard("Stok tersedia", totalStock, `${available.length} jenis barang tersedia`, "catalog")}
        ${statCard("Tidak tersedia", unavailable.length, "Jenis barang sedang nonaktif/dipinjam", "alert")}
        ${statCard("Perlu validasi", returned.length, "Pengembalian menunggu pemeriksaan", "return")}
      </section>
      ${tableCard("Pengembalian Terbaru", "Periksa kondisi dan selesaikan proses pengembalian.", returned.slice(0, 5), urlFor("pages/sarpras/laporan.html"), "Tidak ada pengembalian yang menunggu validasi.")}`;
  }
}
