import { initLayout, pageHeading } from "../components/layout.js";
import { getBorrowingsDetailed } from "../services/api.js";
import { urlFor } from "../services/auth.js";
import {
  borrowingNumber,
  emptyState,
  escapeAttribute,
  escapeHTML,
  formatDate,
  icon,
  openModal,
  statusBadge
} from "../utils/ui.js";

const role = document.body.dataset.role;
const layout = initLayout({ title: "Riwayat Peminjaman", active: "history", expectedRole: role });

if (layout) {
  const { user, content } = layout;
  const terminalStatuses = ["Validated", "Rejected", "Cancelled"];
  const state = { filter: "all", search: "" };

  content.innerHTML = `
    ${pageHeading("Riwayat Peminjaman", role === "peminjam" ? "Lihat kembali pengajuan yang telah selesai, ditolak, atau dibatalkan." : "Arsip seluruh transaksi yang telah mencapai status akhir.")}
    <section class="toolbar">
      <div class="toolbar-filters">
        <label class="search-field">${icon("search")}<span class="sr-only">Cari riwayat</span><input class="form-control" type="search" placeholder="Cari ID, peminjam, atau barang..." data-search></label>
        <label><span class="sr-only">Filter status</span><select class="form-control filter-select" data-filter><option value="all">Semua status akhir</option><option value="Validated">Selesai</option><option value="Rejected">Ditolak</option><option value="Cancelled">Dibatalkan</option></select></label>
      </div>
      <p class="text-muted text-sm mb-0" data-count></p>
    </section>
    <section class="card" id="history-list"></section>`;

  const list = content.querySelector("#history-list");

  function allData() {
    return getBorrowingsDetailed({ userId: role === "peminjam" ? user.id_account : null })
      .filter((borrowing) => terminalStatuses.includes(borrowing.status));
  }

  function filteredData() {
    const term = state.search.trim().toLowerCase();
    return allData().filter((borrowing) => {
      const statusMatch = state.filter === "all" || borrowing.status === state.filter;
      const searchable = `${borrowingNumber(borrowing.id_borrowing)} ${borrowing.borrower?.name} ${borrowing.institution_name} ${borrowing.organization_name} ${borrowing.borrower?.organization_name} ${borrowing.details.map((detail) => detail.item?.item_name).join(" ")}`.toLowerCase();
      return statusMatch && (!term || searchable.includes(term));
    });
  }

  function letterUrl(id) {
    const target = new URL(urlFor("pages/shared/surat-peminjaman.html"));
    target.searchParams.set("id", id);
    return target.href;
  }

  function render() {
    const borrowings = filteredData();
    content.querySelector("[data-count]").textContent = `${borrowings.length} riwayat`;
    if (!borrowings.length) {
      list.innerHTML = emptyState({
        iconName: "history",
        title: "Belum ada riwayat",
        message: state.search || state.filter !== "all" ? "Tidak ada riwayat yang sesuai dengan filter." : "Transaksi yang selesai, ditolak, atau dibatalkan akan tersimpan di sini."
      });
      return;
    }

    list.innerHTML = `<div class="table-responsive"><table class="data-table">
      <thead><tr><th>Transaksi</th>${role !== "peminjam" ? "<th>Peminjam</th>" : ""}<th>Barang</th><th>Periode</th><th>Status</th><th>Aksi</th></tr></thead>
      <tbody>${borrowings.map((borrowing) => {
        const detail = borrowing.details[0];
        return `<tr>
          <td><div class="table-primary">${escapeHTML(borrowingNumber(borrowing.id_borrowing))}</div><div class="table-secondary">${formatDate(borrowing.created_at, { short: true })}</div></td>
          ${role !== "peminjam" ? `<td><div class="table-primary">${escapeHTML(borrowing.borrower?.name || "Akun tidak ditemukan")}</div><div class="table-secondary">${escapeHTML(borrowing.borrower?.organization_name || "—")}</div></td>` : ""}
          <td><div class="table-primary">${escapeHTML(detail?.item?.item_name || "Barang tidak ditemukan")}</div><div class="table-secondary">${detail?.quantity || 0} barang</div></td>
          <td><div>${formatDate(borrowing.borrowing_date, { short: true })}</div><div class="table-secondary">s.d. ${formatDate(borrowing.return_date, { short: true })}</div></td>
          <td>${statusBadge(borrowing.status)}</td>
          <td><div class="table-actions"><button class="btn btn-secondary btn-sm" type="button" data-detail="${escapeAttribute(borrowing.id_borrowing)}">${icon("eye")} Detail</button>${role === "peminjam" && borrowing.status === "Validated" ? `<a class="btn btn-secondary btn-sm" href="${escapeAttribute(letterUrl(borrowing.id_borrowing))}">${icon("file")} Surat</a>` : ""}</div></td>
        </tr>`;
      }).join("")}</tbody>
    </table></div>`;
  }

  function showDetail(borrowing) {
    openModal({
      title: `Riwayat ${borrowingNumber(borrowing.id_borrowing)}`,
      description: "Informasi transaksi yang tersimpan dalam arsip.",
      body: `
        <div style="display:flex;justify-content:space-between;gap:12px;align-items:center;margin-bottom:17px"><strong>Status akhir</strong>${statusBadge(borrowing.status)}</div>
        <dl class="detail-list" style="margin-bottom:18px">
          <div><dt>Peminjam</dt><dd>${escapeHTML(borrowing.borrower?.name || "—")}</dd></div>
          <div><dt>Instansi/Fakultas</dt><dd>${escapeHTML(borrowing.institution_name || borrowing.borrower?.organization_name || "—")}</dd></div>
          <div><dt>Organisasi</dt><dd>${escapeHTML(borrowing.organization_name || "Individu")}</dd></div>
          <div><dt>Tanggal pinjam</dt><dd>${formatDate(borrowing.borrowing_date)}</dd></div>
          <div><dt>Tanggal kembali</dt><dd>${formatDate(borrowing.return_date)}</dd></div>
        </dl>
        ${borrowing.reason ? `<div class="alert alert-danger" style="margin-top:16px">${icon("info")}<div><strong>Alasan ${borrowing.status === "Rejected" ? "penolakan" : "pembatalan"}</strong><br>${escapeHTML(borrowing.reason)}</div></div>` : ""}
        ${borrowing.return_record ? `<div class="alert" style="margin-top:16px">${icon("checkCircle")}<div><strong>Pengembalian tervalidasi</strong><br>Kondisi akhir: ${escapeHTML(borrowing.return_record.condition)}</div></div>` : ""}
        ${borrowing.sanctions?.length ? `<div style="margin-top:16px"><strong>Sanksi Terkait</strong><div class="sanction-list">${borrowing.sanctions.map((entry) => `<div class="sanction-card"><div class="sanction-card-top">${statusBadge(entry.type)} ${statusBadge(entry.status)}</div><p>${escapeHTML(entry.note)}</p></div>`).join("")}</div></div>` : ""}`,
      footer: `<button class="btn btn-secondary" type="button" data-modal-close>Tutup</button>`,
      large: true
    });
  }

  content.querySelector("[data-search]").addEventListener("input", (event) => { state.search = event.target.value; render(); });
  content.querySelector("[data-filter]").addEventListener("change", (event) => { state.filter = event.target.value; render(); });
  list.addEventListener("click", (event) => {
    const button = event.target.closest("[data-detail]");
    if (!button) return;
    const borrowing = allData().find((entry) => entry.id_borrowing === button.dataset.detail);
    if (borrowing) showDetail(borrowing);
  });
  render();
}
