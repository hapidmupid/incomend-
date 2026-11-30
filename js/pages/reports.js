import { initLayout, pageHeading } from "../components/layout.js";
import { getBorrowingsDetailed, validateReturn } from "../services/api.js";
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

const layout = initLayout({ title: "Laporan & Validasi", active: "reports", expectedRole: "sarpras" });

if (layout) {
  const { content } = layout;
  const state = { filter: "Returned", search: "" };

  content.innerHTML = `
    ${pageHeading("Laporan & Validasi", "Pantau seluruh transaksi dan validasi barang yang telah dikembalikan.")}
    <section class="toolbar">
      <div class="toolbar-filters">
        <label class="search-field">${icon("search")}<span class="sr-only">Cari laporan</span><input class="form-control" type="search" placeholder="Cari peminjam atau barang..." data-search></label>
        <div class="segmented-tabs" role="tablist">
          <button class="tab-button active" type="button" data-filter="Returned">Perlu Validasi</button>
          <button class="tab-button" type="button" data-filter="active">Peminjaman Aktif</button>
          <button class="tab-button" type="button" data-filter="all">Semua Laporan</button>
        </div>
      </div>
      <p class="text-muted text-sm mb-0" data-count></p>
    </section>
    <section class="card" id="report-list"></section>`;

  const list = content.querySelector("#report-list");

  function allData() {
    return getBorrowingsDetailed();
  }

  function filteredData() {
    const term = state.search.trim().toLowerCase();
    return allData().filter((borrowing) => {
      const statusMatch = state.filter === "all" || (state.filter === "active" ? ["Approved", "Returned"].includes(borrowing.status) : borrowing.status === state.filter);
      const searchable = `${borrowing.borrower?.name} ${borrowing.institution_name} ${borrowing.organization_name} ${borrowing.details.map((detail) => detail.item?.item_name).join(" ")} ${borrowingNumber(borrowing.id_borrowing)}`.toLowerCase();
      return statusMatch && (!term || searchable.includes(term));
    });
  }

  function render() {
    const borrowings = filteredData();
    content.querySelector("[data-count]").textContent = `${borrowings.length} transaksi`;
    if (!borrowings.length) {
      list.innerHTML = emptyState({
        iconName: state.filter === "Returned" ? "checkCircle" : "chart",
        title: state.filter === "Returned" ? "Semua pengembalian tervalidasi" : "Laporan tidak ditemukan",
        message: state.filter === "Returned" ? "Belum ada pengembalian baru yang perlu diperiksa." : "Coba ubah filter atau kata pencarian."
      });
      return;
    }

    list.innerHTML = `<div class="table-responsive"><table class="data-table">
      <thead><tr><th>Transaksi</th><th>Peminjam</th><th>Barang</th><th>Status</th><th>Aksi</th></tr></thead>
      <tbody>${borrowings.map((borrowing) => {
        const detail = borrowing.details[0];
        return `<tr>
          <td><div class="table-primary">${escapeHTML(borrowingNumber(borrowing.id_borrowing))}</div><div class="table-secondary">${formatDate(borrowing.borrowing_date, { short: true })} – ${formatDate(borrowing.return_date, { short: true })}</div></td>
          <td><div class="table-primary">${escapeHTML(borrowing.borrower?.name || "Akun tidak ditemukan")}</div><div class="table-secondary">${escapeHTML(borrowing.borrower?.organization_name || "—")}</div></td>
          <td><div class="table-primary">${escapeHTML(detail?.item?.item_name || "Barang tidak ditemukan")}</div><div class="table-secondary">${detail?.quantity || 0} barang</div></td>
          <td>${statusBadge(borrowing.status)}</td>
          <td><div class="table-actions"><button class="btn btn-secondary btn-sm" type="button" data-action="detail" data-id="${escapeAttribute(borrowing.id_borrowing)}">${icon("eye")} Detail</button>${borrowing.status === "Returned" ? `<button class="btn btn-primary btn-sm" type="button" data-action="validate" data-id="${escapeAttribute(borrowing.id_borrowing)}">${icon("check")} Validasi</button>` : ""}</div></td>
        </tr>`;
      }).join("")}</tbody>
    </table></div>`;
  }

  function showDetail(borrowing) {
    openModal({
      title: `Laporan ${borrowingNumber(borrowing.id_borrowing)}`,
      description: "Rincian transaksi peminjaman dan pengembalian.",
      body: `
        <div style="display:flex;justify-content:space-between;gap:12px;align-items:center;margin-bottom:17px"><strong>Status transaksi</strong>${statusBadge(borrowing.status)}</div>
        <dl class="detail-list" style="margin-bottom:18px">
          <div><dt>Peminjam</dt><dd>${escapeHTML(borrowing.borrower?.name || "—")}</dd></div>
          <div><dt>Instansi/Fakultas</dt><dd>${escapeHTML(borrowing.institution_name || borrowing.borrower?.organization_name || "—")}</dd></div>
          <div><dt>Organisasi</dt><dd>${escapeHTML(borrowing.organization_name || "Individu")}</dd></div>
          <div><dt>Jadwal pinjam</dt><dd>${formatDate(borrowing.borrowing_date)} – ${formatDate(borrowing.return_date)}</dd></div>
          <div><dt>Tanggal dikembalikan</dt><dd>${formatDate(borrowing.return_record?.return_date)}</dd></div>
        </dl>
        ${borrowing.return_record ? `<div class="alert" style="margin-top:16px">${icon("return")}<div><strong>Kondisi yang dilaporkan peminjam</strong><br>${escapeHTML(borrowing.return_record.condition)}</div></div>` : `<div class="alert alert-warning" style="margin-top:16px">${icon("clock")} Peminjam belum mengonfirmasi pengembalian barang.</div>`}`,
      footer: `<button class="btn btn-secondary" type="button" data-modal-close>Tutup</button>`,
      large: true
    });
  }

  content.querySelector("[data-search]").addEventListener("input", (event) => { state.search = event.target.value; render(); });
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
    const borrowing = allData().find((entry) => entry.id_borrowing === button.dataset.id);
    if (!borrowing) return;
    if (button.dataset.action === "detail") showDetail(borrowing);
    if (button.dataset.action === "validate") {
      const condition = await confirmDialog({
        title: "Validasi pengembalian?",
        message: "Pastikan jumlah dan kondisi fisik barang telah diperiksa. Setelah divalidasi, barang kembali tersedia.",
        confirmText: "Yakin, validasi",
        reasonLabel: "Kondisi akhir barang",
        reasonPlaceholder: "Catat kondisi barang setelah diperiksa",
        reasonRequired: true,
        defaultReason: borrowing.return_record?.condition || "Baik"
      });
      if (!condition) return;
      try {
        validateReturn(borrowing.id_borrowing, condition);
        render();
        showToast("Pengembalian berhasil divalidasi dan stok kembali tersedia.");
      } catch (error) { showToast(error.message, "error"); }
    }
  });

  render();
}
