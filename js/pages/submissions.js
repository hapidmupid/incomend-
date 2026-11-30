import { initLayout, pageHeading } from "../components/layout.js";
import { getBorrowingsDetailed, reviewBorrowing } from "../services/api.js";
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

const layout = initLayout({ title: "Pengajuan Peminjaman", active: "submissions", expectedRole: "ketum" });

if (layout) {
  const { content } = layout;
  const state = { filter: "Pending", search: "" };

  content.innerHTML = `
    ${pageHeading("Pengajuan Peminjaman", "Tinjau kelayakan pengajuan lalu setujui atau tolak dengan alasan yang jelas.")}
    <section class="toolbar">
      <div class="toolbar-filters">
        <label class="search-field">${icon("search")}<span class="sr-only">Cari pengajuan</span><input class="form-control" type="search" placeholder="Cari peminjam atau barang..." data-search></label>
        <div class="segmented-tabs" role="tablist">
          <button class="tab-button active" type="button" data-filter="Pending">Perlu Ditinjau</button>
          <button class="tab-button" type="button" data-filter="processed">Sudah Diproses</button>
          <button class="tab-button" type="button" data-filter="all">Semua</button>
        </div>
      </div>
      <p class="text-muted text-sm mb-0" data-count></p>
    </section>
    <section class="card" id="submission-list"></section>`;

  const list = content.querySelector("#submission-list");
  const terminalOrProgressed = ["Approved", "Rejected", "Cancelled", "Returned", "Validated"];

  function allData() {
    return getBorrowingsDetailed();
  }

  function filteredData() {
    const term = state.search.trim().toLowerCase();
    return allData().filter((borrowing) => {
      const statusMatch = state.filter === "all" || (state.filter === "processed" ? terminalOrProgressed.includes(borrowing.status) : borrowing.status === state.filter);
      const text = `${borrowing.borrower?.name} ${borrowing.institution_name} ${borrowing.organization_name} ${borrowing.borrower?.organization_name} ${borrowing.details.map((detail) => detail.item?.item_name).join(" ")} ${borrowingNumber(borrowing.id_borrowing)}`.toLowerCase();
      return statusMatch && (!term || text.includes(term));
    });
  }

  function actionButtons(borrowing) {
    const detail = `<button class="btn btn-secondary btn-sm" type="button" data-action="detail" data-id="${escapeAttribute(borrowing.id_borrowing)}">${icon("eye")} Detail</button>`;
    if (borrowing.status !== "Pending") return detail;
    return `${detail}<button class="btn btn-danger-soft btn-sm" type="button" data-action="reject" data-id="${escapeAttribute(borrowing.id_borrowing)}">Tolak</button><button class="btn btn-primary btn-sm" type="button" data-action="approve" data-id="${escapeAttribute(borrowing.id_borrowing)}">${icon("check")} Setujui</button>`;
  }

  function render() {
    const borrowings = filteredData();
    content.querySelector("[data-count]").textContent = `${borrowings.length} pengajuan`;
    if (!borrowings.length) {
      list.innerHTML = emptyState({
        iconName: "clipboard",
        title: state.filter === "Pending" ? "Tidak ada antrean pengajuan" : "Data tidak ditemukan",
        message: state.filter === "Pending" ? "Semua pengajuan telah ditinjau. Antrean baru akan muncul di sini." : "Coba ubah filter atau kata pencarian."
      });
      return;
    }
    list.innerHTML = `<div class="table-responsive"><table class="data-table">
      <thead><tr><th>Peminjam</th><th>Barang</th><th>Jadwal</th><th>Status</th><th>Aksi</th></tr></thead>
      <tbody>${borrowings.map((borrowing) => {
        const detail = borrowing.details[0];
        return `<tr>
          <td><div class="user-cell"><span class="mini-avatar">${escapeHTML((borrowing.borrower?.name || "NA").split(/\s+/).slice(0, 2).map((value) => value[0]).join(""))}</span><div><div class="table-primary">${escapeHTML(borrowing.borrower?.name || "Akun tidak ditemukan")}</div><div class="table-secondary">${escapeHTML(borrowing.institution_name || borrowing.borrower?.organization_name || "—")}${borrowing.organization_name ? ` · ${escapeHTML(borrowing.organization_name)}` : " · Individu"}</div></div></div></td>
          <td><div class="table-primary">${escapeHTML(detail?.item?.item_name || "Barang tidak ditemukan")}</div><div class="table-secondary">${detail?.quantity || 0} barang · ${escapeHTML(borrowingNumber(borrowing.id_borrowing))}</div></td>
          <td><div>${formatDate(borrowing.borrowing_date, { short: true })}</div><div class="table-secondary">s.d. ${formatDate(borrowing.return_date, { short: true })}</div></td>
          <td>${statusBadge(borrowing.status)}</td>
          <td><div class="table-actions">${actionButtons(borrowing)}</div></td>
        </tr>`;
      }).join("")}</tbody>
    </table></div>`;
  }

  function showDetail(borrowing) {
    openModal({
      title: `Pengajuan ${borrowingNumber(borrowing.id_borrowing)}`,
      description: "Tinjau identitas, barang, dan jadwal sebelum mengambil keputusan.",
      body: `
        <div style="display:flex;justify-content:space-between;gap:12px;align-items:center;margin-bottom:17px"><strong>Detail pengajuan</strong>${statusBadge(borrowing.status)}</div>
        <dl class="detail-list" style="margin-bottom:18px">
          <div><dt>Nama peminjam</dt><dd>${escapeHTML(borrowing.borrower?.name || "—")}</dd></div>
          <div><dt>Instansi/Fakultas</dt><dd>${escapeHTML(borrowing.institution_name || borrowing.borrower?.organization_name || "—")}</dd></div>
          <div><dt>Organisasi</dt><dd>${escapeHTML(borrowing.organization_name || "Individu")}</dd></div>
          <div><dt>Email</dt><dd>${escapeHTML(borrowing.borrower?.email || "—")}</dd></div>
          <div><dt>Periode</dt><dd>${formatDate(borrowing.borrowing_date)} – ${formatDate(borrowing.return_date)}</dd></div>
        </dl>
        <div class="table-responsive"><table class="data-table" style="border:1px solid var(--border-color)"><thead><tr><th>Barang</th><th>Jumlah</th><th>Status Barang</th></tr></thead><tbody>${borrowing.details.map((detail) => `<tr><td>${escapeHTML(detail.item?.item_name || "Barang dihapus")}</td><td>${detail.quantity}</td><td>${detail.item ? statusBadge(detail.item.status) : "—"}</td></tr>`).join("")}</tbody></table></div>
        ${borrowing.reason ? `<div class="alert alert-danger" style="margin-top:16px">${icon("info")}<div><strong>Alasan</strong><br>${escapeHTML(borrowing.reason)}</div></div>` : ""}`,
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
    if (button.dataset.action === "approve") {
      const confirmed = await confirmDialog({
        title: "Setujui pengajuan?",
        message: `Pengajuan ${borrowingNumber(borrowing.id_borrowing)} akan disetujui dan surat digital diaktifkan. Stok sudah dikurangi sejak pengajuan dibuat.`,
        confirmText: "Yakin, setujui"
      });
      if (!confirmed) return;
      try {
        reviewBorrowing(borrowing.id_borrowing, "Approved");
        render();
        showToast("Pengajuan disetujui dan notifikasi telah dikirim.");
      } catch (error) { showToast(error.message, "error"); }
    }
    if (button.dataset.action === "reject") {
      const reason = await confirmDialog({
        title: "Tolak pengajuan?",
        message: "Peminjam akan menerima alasan penolakan melalui notifikasi simulasi email.",
        confirmText: "Yakin, tolak",
        danger: true,
        reasonLabel: "Alasan penolakan",
        reasonPlaceholder: "Jelaskan alasan penolakan secara jelas",
        reasonRequired: true
      });
      if (!reason) return;
      try {
        reviewBorrowing(borrowing.id_borrowing, "Rejected", reason);
        render();
        showToast("Pengajuan ditolak dan notifikasi telah dikirim.");
      } catch (error) { showToast(error.message, "error"); }
    }
  });

  render();
}
