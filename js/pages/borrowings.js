import { initLayout, pageHeading } from "../components/layout.js";
import { cancelBorrowing, confirmReturn, getBorrowingsForCurrentUser } from "../services/api.js";
import { urlFor } from "../services/auth.js";
import {
  borrowingNumber,
  confirmDialog,
  emptyState,
  escapeAttribute,
  escapeHTML,
  formatDate,
  icon,
  openModal,
  showToast,
  statusBadge
} from "../utils/ui.js";

const layout = initLayout({ title: "Peminjaman Saya", active: "borrowings", expectedRole: "peminjam" });

if (layout) {
  const { content } = layout;
  const activeStatuses = ["Pending", "Approved", "Returned"];
  const state = { filter: "all" };

  content.innerHTML = `
    ${pageHeading("Peminjaman Saya", "Pantau pengajuan aktif, cetak surat, atau konfirmasi pengembalian.", `<a class="btn btn-primary" href="${urlFor("pages/peminjam/katalog.html")}">${icon("plus")} Pinjam Barang</a>`)}
    <div class="segmented-tabs" role="tablist" aria-label="Filter peminjaman" style="margin-bottom:18px">
      <button class="tab-button active" type="button" data-filter="all">Semua Aktif</button>
      <button class="tab-button" type="button" data-filter="Pending">Menunggu</button>
      <button class="tab-button" type="button" data-filter="Approved">Disetujui</button>
      <button class="tab-button" type="button" data-filter="Returned">Menunggu Validasi</button>
    </div>
    <section class="card" id="borrowing-list"></section>`;

  const list = content.querySelector("#borrowing-list");

  function data() {
    return getBorrowingsForCurrentUser().filter((borrowing) => activeStatuses.includes(borrowing.status));
  }

  function itemSummary(borrowing) {
    const first = borrowing.details[0];
    const additional = borrowing.details.length - 1;
    return `${first?.item?.item_name || "Barang tidak ditemukan"}${additional > 0 ? ` +${additional} lainnya` : ""}`;
  }

  function letterUrl(id) {
    const target = new URL(urlFor("pages/shared/surat-peminjaman.html"));
    target.searchParams.set("id", id);
    return target.href;
  }

  function actions(borrowing) {
    const detail = `<button class="btn btn-secondary btn-sm" type="button" data-action="detail" data-id="${escapeAttribute(borrowing.id_borrowing)}">${icon("eye")} Detail</button>`;
    if (borrowing.status === "Pending") {
      return `${detail}<button class="btn btn-danger-soft btn-sm" type="button" data-action="cancel" data-id="${escapeAttribute(borrowing.id_borrowing)}">Batalkan</button>`;
    }
    if (borrowing.status === "Approved") {
      return `${detail}<a class="btn btn-secondary btn-sm" href="${escapeAttribute(letterUrl(borrowing.id_borrowing))}">${icon("file")} Surat</a><button class="btn btn-primary btn-sm" type="button" data-action="return" data-id="${escapeAttribute(borrowing.id_borrowing)}">${icon("return")} Kembalikan</button>`;
    }
    return `${detail}<a class="btn btn-secondary btn-sm" href="${escapeAttribute(letterUrl(borrowing.id_borrowing))}">${icon("file")} Surat</a><button class="btn btn-soft btn-sm" type="button" disabled>Menunggu Sarpras</button>`;
  }

  function render() {
    const all = data();
    const filtered = state.filter === "all" ? all : all.filter((borrowing) => borrowing.status === state.filter);
    if (!filtered.length) {
      list.innerHTML = emptyState({
        iconName: "clipboard",
        title: state.filter === "all" ? "Belum ada peminjaman aktif" : "Tidak ada data pada status ini",
        message: state.filter === "all" ? "Pilih barang dari katalog untuk membuat pengajuan baru." : "Coba pilih filter lain untuk melihat peminjaman Anda.",
        action: state.filter === "all" ? `<a class="btn btn-primary" href="${urlFor("pages/peminjam/katalog.html")}">Buka Katalog</a>` : ""
      });
      return;
    }

    list.innerHTML = `<div class="table-responsive"><table class="data-table">
      <thead><tr><th>Pengajuan</th><th>Barang</th><th>Periode</th><th>Status</th><th>Aksi</th></tr></thead>
      <tbody>${filtered.map((borrowing) => `
        <tr>
          <td><div class="table-primary">${escapeHTML(borrowingNumber(borrowing.id_borrowing))}</div><div class="table-secondary">Diajukan ${formatDate(borrowing.created_at, { short: true })}</div></td>
          <td><div class="table-primary">${escapeHTML(itemSummary(borrowing))}</div><div class="table-secondary">${borrowing.details.reduce((total, detail) => total + Number(detail.quantity), 0)} barang</div></td>
          <td><div>${formatDate(borrowing.borrowing_date, { short: true })}</div><div class="table-secondary">s.d. ${formatDate(borrowing.return_date, { short: true })}</div></td>
          <td>${statusBadge(borrowing.status)}</td>
          <td><div class="table-actions">${actions(borrowing)}</div></td>
        </tr>`).join("")}</tbody>
    </table></div>`;
  }

  function showDetail(borrowing) {
    openModal({
      title: `Detail ${borrowingNumber(borrowing.id_borrowing)}`,
      description: "Informasi lengkap pengajuan peminjaman.",
      body: `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:17px"><strong>Status pengajuan</strong>${statusBadge(borrowing.status)}</div>
        <dl class="detail-list" style="margin-bottom:17px">
          <div><dt>Tanggal pinjam</dt><dd>${formatDate(borrowing.borrowing_date)}</dd></div>
          <div><dt>Tanggal kembali</dt><dd>${formatDate(borrowing.return_date)}</dd></div>
          <div><dt>Instansi/Fakultas</dt><dd>${escapeHTML(borrowing.institution_name || borrowing.borrower?.organization_name || "—")}</dd></div>
          <div><dt>Organisasi</dt><dd>${escapeHTML(borrowing.organization_name || "Individu")}</dd></div>
          <div><dt>Dibuat</dt><dd>${formatDate(borrowing.created_at)}</dd></div>
        </dl>
        <h3 style="font-size:1rem;margin-bottom:9px">Barang dipinjam</h3>
        ${borrowing.reason ? `<div class="alert alert-danger" style="margin-top:16px">${icon("info")}<div><strong>Alasan</strong><br>${escapeHTML(borrowing.reason)}</div></div>` : ""}
        ${borrowing.return_record ? `<div class="alert" style="margin-top:16px">${icon("return")}<div><strong>Kondisi saat dikembalikan</strong><br>${escapeHTML(borrowing.return_record.condition)}</div></div>` : ""}`,
      footer: `<button class="btn btn-secondary" type="button" data-modal-close>Tutup</button>` ,
      large: true
    });
  }

  content.querySelectorAll("[data-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      content.querySelectorAll("[data-filter]").forEach((entry) => entry.classList.toggle("active", entry === button));
      state.filter = button.dataset.filter;
      render();
    });
  });

  list.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const borrowing = data().find((entry) => entry.id_borrowing === button.dataset.id);
    if (!borrowing) return;
    if (button.dataset.action === "detail") showDetail(borrowing);
    if (button.dataset.action === "cancel") {
      const reason = await confirmDialog({
        title: "Batalkan pengajuan?",
        message: "Pengajuan yang dibatalkan tidak dapat diaktifkan kembali. Stok barang akan dikembalikan.",
        confirmText: "Yakin, batalkan",
        danger: true,
        reasonLabel: "Alasan pembatalan",
        reasonPlaceholder: "Jelaskan alasan pembatalan pengajuan",
        reasonRequired: true
      });
      if (!reason) return;
      try {
        cancelBorrowing(borrowing.id_borrowing, reason);
        render();
        showToast("Pengajuan dibatalkan dan notifikasi telah dikirim.");
      } catch (error) { showToast(error.message, "error"); }
    }
    if (button.dataset.action === "return") {
      const condition = await confirmDialog({
        title: "Konfirmasi pengembalian?",
        message: "Pastikan barang sudah diserahkan kepada pengurus Sarpras untuk diperiksa.",
        confirmText: "Yakin, kembalikan",
        reasonLabel: "Kondisi barang",
        reasonPlaceholder: "Contoh: Baik, lengkap, tidak ada kerusakan",
        reasonRequired: true,
        defaultReason: "Baik"
      });
      if (!condition) return;
      try {
        confirmReturn(borrowing.id_borrowing, condition);
        render();
        showToast("Pengembalian dikonfirmasi. Menunggu validasi Sarpras.");
      } catch (error) { showToast(error.message, "error"); }
    }
  });

  render();
}
