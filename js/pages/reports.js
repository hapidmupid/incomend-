import { initLayout, pageHeading } from "../components/layout.js";
import { getBorrowingsDetailed, validateReturn } from "../services/api.js";
import {
  borrowingNumber,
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
        ${borrowing.return_record ? `<div class="alert" style="margin-top:16px">${icon("return")}<div><strong>Kondisi yang dilaporkan peminjam</strong><br>${escapeHTML(borrowing.return_record.condition)}</div></div>` : `<div class="alert alert-warning" style="margin-top:16px">${icon("clock")} Peminjam belum mengonfirmasi pengembalian barang.</div>`}
        ${borrowing.sanctions?.length ? `<div style="margin-top:16px"><strong>Sanksi Tercatat</strong><div class="sanction-list">${borrowing.sanctions.map((entry) => `<div class="sanction-card"><div class="sanction-card-top">${statusBadge(entry.type)} ${statusBadge(entry.status)}</div><p>${escapeHTML(entry.note)}</p></div>`).join("")}</div></div>` : ""}`,
      footer: `<button class="btn btn-secondary" type="button" data-modal-close>Tutup</button>`,
      large: true
    });
  }

  function openValidationModal(borrowing) {
    const isLate = Boolean(borrowing.return_record?.return_date && borrowing.return_record.return_date > borrowing.return_date);
    const detail = borrowing.details[0];
    const itemName = detail?.item?.item_name || "barang";
    const qty = detail?.quantity || 1;
    const defaultNote = borrowing.return_record?.condition || "Baik dan lengkap";

    const modal = openModal({
      title: `Validasi Pengembalian ${borrowingNumber(borrowing.id_borrowing)}`,
      description: `Periksa kondisi fisik ${qty} ${itemName} sebelum menyelesaikan transaksi.`,
      large: true,
      body: `
        ${isLate ? `<div class="alert alert-danger" style="margin-bottom:16px">${icon("alert")}<div><strong>Terdeteksi Keterlambatan Pengembalian</strong><br>Batas kembali: ${formatDate(borrowing.return_date, { short: true })}, dikembalikan: ${formatDate(borrowing.return_record.return_date, { short: true })}. Akun peminjam otomatis berstatus <strong>Blacklist</strong>.</div></div>` : ""}
        <div class="form-group">
          <span class="form-label required">Kategori Kondisi Fisik Barang</span>
          <div class="condition-options" data-condition-group>
            <label class="condition-option is-selected">
              <input type="radio" name="condition_level" value="Baik" checked>
              <div>
                <strong>Baik (Normal / Utuh)</strong>
                <span>Barang lengkap dan berfungsi normal. Tidak ada sanksi; stok langsung kembali tersedia.</span>
              </div>
            </label>
            <label class="condition-option">
              <input type="radio" name="condition_level" value="Rusak Ringan">
              <div>
                <strong>Rusak Ringan (Masih Layak Pakai)</strong>
                <span>Lecet atau kerusakan minor, barang masih bisa dipakai semestinya. Sanksi: <strong>Peringatan</strong> resmi pada akun peminjam.</span>
              </div>
            </label>
            <label class="condition-option">
              <input type="radio" name="condition_level" value="Rusak Berat">
              <div>
                <strong>Rusak Berat (Tidak Layak Pakai)</strong>
                <span>Barang rusak parah/tidak dapat digunakan. Sanksi: <strong>Wajib ganti ${qty} ${escapeHTML(itemName)} yang sesuai</strong> (tidak menggunakan uang).</span>
              </div>
            </label>
          </div>
        </div>
        <div class="form-group" style="margin-bottom:0">
          <label class="form-label required" for="val-condition-note">Catatan Pemeriksaan Sarpras</label>
          <textarea class="form-control" id="val-condition-note" placeholder="Catat kondisi fisik barang hasil pemeriksaan">${escapeHTML(defaultNote)}</textarea>
          <p class="field-error" data-val-error></p>
        </div>`,
      footer: `
        <button class="btn btn-secondary" type="button" data-modal-close>Batal</button>
        <button class="btn btn-primary" type="button" data-val-submit>${icon("check")} Simpan Validasi</button>`,
      onOpen: (overlay) => {
        const noteInput = overlay.querySelector("#val-condition-note");
        const errorEl = overlay.querySelector("[data-val-error]");
        const options = overlay.querySelectorAll(".condition-option");

        options.forEach((option) => {
          const radio = option.querySelector('input[type="radio"]');
          radio.addEventListener("change", () => {
            options.forEach((entry) => entry.classList.toggle("is-selected", entry === option));
            if (radio.value === "Baik") noteInput.value = defaultNote;
            if (radio.value === "Rusak Ringan") noteInput.value = "Rusak ringan (lecet minor, masih dapat dipakai semestinya)";
            if (radio.value === "Rusak Berat") noteInput.value = `Rusak berat (tidak layak pakai — wajib ganti ${qty} ${itemName} yang sesuai, bukan uang)`;
            if (errorEl) errorEl.textContent = "";
          });
        });

        overlay.querySelector("[data-val-submit]").addEventListener("click", () => {
          const selected = overlay.querySelector('input[name="condition_level"]:checked')?.value || "Baik";
          const note = noteInput.value.trim();
          if (!note) {
            noteInput.classList.add("is-invalid");
            errorEl.textContent = "Catatan pemeriksaan wajib diisi.";
            noteInput.focus();
            return;
          }
          try {
            const res = validateReturn(borrowing.id_borrowing, note, { conditionLevel: selected });
            modal.close();
            render();
            if (res.damageSanction?.type === "Replacement") {
              showToast("Validasi disimpan. Sanksi Wajib Ganti Barang telah dicatat pada akun peminjam.", "warning");
            } else if (res.damageSanction?.type === "Warning") {
              showToast("Validasi disimpan. Peringatan kerusakan ringan telah dikirim ke peminjam.", "warning");
            } else {
              showToast("Pengembalian berhasil divalidasi dan stok kembali tersedia.");
            }
          } catch (error) {
            showToast(error.message, "error");
          }
        });
      }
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

  list.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const borrowing = allData().find((entry) => entry.id_borrowing === button.dataset.id);
    if (!borrowing) return;
    if (button.dataset.action === "detail") showDetail(borrowing);
    if (button.dataset.action === "validate") openValidationModal(borrowing);
  });

  render();
}
