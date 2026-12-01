import { initLayout, pageHeading } from "../components/layout.js";
import { createBorrowing, createItem, getItems, getUserSanctionSummary, softDeleteItem, toggleItemStatus, updateItem } from "../services/api.js";
import { urlFor } from "../services/auth.js";
import { formValues, isFasilkomInstitution, todayISO, validateDateRange, validateQuantity } from "../utils/validator.js";
import {
  clearFormErrors,
  confirmDialog,
  emptyState,
  escapeAttribute,
  escapeHTML,
  icon,
  itemEmoji,
  openModal,
  sanctionBannerHTML,
  showFormErrors,
  showToast,
  statusBadge
} from "../utils/ui.js";

const role = document.body.dataset.role;
const isManager = role === "sarpras";
const title = isManager ? "Kelola Katalog" : "Katalog Barang";
const layout = initLayout({ title, active: "catalog", expectedRole: role });

if (layout) {
  const { content, user } = layout;
  const query = new URLSearchParams(window.location.search).get("q") || "";
  const state = { search: query, status: "all" };

  const sanctionSummary = role === "peminjam" ? getUserSanctionSummary(user.id_account) : null;

  content.innerHTML = `
    ${pageHeading(
      title,
      isManager ? "Tambah, perbarui, dan atur ketersediaan inventaris." : "Temukan perlengkapan olahraga dan lihat ketersediaannya.",
      isManager ? `<button class="btn btn-primary" type="button" data-action="add">${icon("plus")} Tambah Barang</button>` : ""
    )}
    <div id="catalog-sanction-banner">${sanctionBannerHTML(sanctionSummary)}</div>
    <section class="toolbar">
      <div class="toolbar-filters">
        <label class="search-field">
          <span class="sr-only">Cari barang</span>${icon("search")}
          <input class="form-control" type="search" value="${escapeAttribute(query)}" placeholder="Cari nama atau deskripsi..." data-catalog-search>
        </label>
        <label>
          <span class="sr-only">Filter status</span>
          <select class="form-control filter-select" data-status-filter>
            <option value="all">Semua status</option>
            <option value="Available">Tersedia</option>
            <option value="Unavailable">Tidak tersedia</option>
          </select>
        </label>
      </div>
      <p class="text-muted text-sm mb-0" data-result-count></p>
    </section>
    <div id="catalog-results"></div>`;

  const results = content.querySelector("#catalog-results");

  function cardActions(item) {
    if (role === "peminjam") {
      const currentSummary = getUserSanctionSummary(user.id_account);
      const unavailable = item.status !== "Available" || item.quantity < 1;
      const blocked = currentSummary.isBlocked;
      const label = blocked ? "Akun Dibatasi" : unavailable ? "Tidak Tersedia" : "Pinjam";
      return `<div class="card-actions">
        <button class="btn btn-secondary btn-sm" type="button" data-action="detail" data-id="${escapeAttribute(item.id_item)}">${icon("eye")} Detail</button>
        <button class="btn btn-primary btn-sm" type="button" data-action="borrow" data-id="${escapeAttribute(item.id_item)}" ${unavailable || blocked ? "disabled" : ""}>${icon("clipboard")} ${label}</button>
      </div>`;
    }
    if (role === "ketum") {
      return `<div class="card-actions"><button class="btn btn-secondary btn-sm" type="button" data-action="detail" data-id="${escapeAttribute(item.id_item)}">${icon("eye")} Lihat Detail</button></div>`;
    }
    return `<div class="card-actions">
      <button class="btn btn-secondary btn-sm" type="button" data-action="detail" data-id="${escapeAttribute(item.id_item)}" aria-label="Detail ${escapeAttribute(item.item_name)}">${icon("eye")}</button>
      <button class="btn btn-soft btn-sm" type="button" data-action="edit" data-id="${escapeAttribute(item.id_item)}">${icon("edit")} Edit</button>
      <button class="btn btn-secondary btn-sm" type="button" data-action="toggle" data-id="${escapeAttribute(item.id_item)}" aria-label="Ubah status">${icon("toggle")}</button>
      <button class="btn btn-danger-soft btn-sm" type="button" data-action="delete" data-id="${escapeAttribute(item.id_item)}" aria-label="Hapus">${icon("trash")}</button>
    </div>`;
  }

  function renderItems() {
    const items = getItems();
    const term = state.search.trim().toLowerCase();
    const filtered = items.filter((item) => {
      const matchesTerm = !term || `${item.item_name} ${item.description}`.toLowerCase().includes(term);
      const matchesStatus = state.status === "all" || item.status === state.status;
      return matchesTerm && matchesStatus;
    });
    content.querySelector("[data-result-count]").textContent = `${filtered.length} dari ${items.length} barang`;

    if (!filtered.length) {
      results.innerHTML = `<section class="card">${emptyState({
        iconName: "search",
        title: "Barang tidak ditemukan",
        message: term ? `Tidak ada barang yang cocok dengan “${state.search}”.` : "Belum ada barang pada status yang dipilih.",
        action: isManager ? `<button class="btn btn-primary" type="button" data-action="add">${icon("plus")} Tambah Barang</button>` : ""
      })}</section>`;
      return;
    }

    results.innerHTML = `<div class="item-grid">${filtered.map((item) => `
      <article class="card item-card">
        <div class="item-visual" aria-hidden="true">${itemEmoji(item.item_name)}</div>
        <div class="item-card-content">
          <div class="item-card-top"><h3>${escapeHTML(item.item_name)}</h3>${statusBadge(item.status)}</div>
          <p class="item-description">${escapeHTML(item.description)}</p>
          <div class="item-meta">
            <span><span class="meta-label">Jumlah stok</span><span class="meta-value">${item.quantity} barang</span></span>
          </div>
          ${cardActions(item)}
        </div>
      </article>`).join("")}</div>`;
  }

  function findItem(id) {
    return getItems().find((item) => item.id_item === id);
  }

  function showDetail(item) {
    const canBorrow = role === "peminjam" && item.status === "Available" && item.quantity > 0 && !getUserSanctionSummary(user.id_account).isBlocked;
    openModal({
      title: "Detail Barang",
      description: "Informasi inventaris terbaru.",
      body: `
        <div class="item-visual" style="height:150px;margin:0 0 18px">${itemEmoji(item.item_name)}</div>
        <div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start;margin-bottom:14px"><div><h3 style="margin-bottom:4px">${escapeHTML(item.item_name)}</h3><p class="text-muted text-sm mb-0">ID: ${escapeHTML(item.id_item)}</p></div>${statusBadge(item.status)}</div>
        <p class="text-muted text-sm">${escapeHTML(item.description)}</p>
        <dl class="detail-list"><div><dt>Jumlah stok</dt><dd>${item.quantity} barang</dd></div></dl>`,
      footer: `<button class="btn btn-secondary" type="button" data-modal-close>Tutup</button>${canBorrow ? `<button class="btn btn-primary" type="button" data-detail-borrow>Pinjam Barang</button>` : ""}`,
      footer: `<button class="btn btn-secondary" type="button" data-modal-close>Tutup</button>${role === "peminjam" && item.status === "Available" && item.quantity > 0 ? `<button class="btn btn-primary" type="button" data-detail-borrow>Pinjam Barang</button>` : ""}`,
      onOpen: (overlay, close) => {
        overlay.querySelector("[data-detail-borrow]")?.addEventListener("click", () => {
          close();
          showBorrowForm(item);
        });
      }
    });
  }

  function tomorrowISO() {
    const date = new Date(`${todayISO()}T00:00:00`);
    date.setDate(date.getDate() + 1);
    const offset = date.getTimezoneOffset();
    return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 10);
  }

  function showBorrowForm(item) {
    const modal = openModal({
      title: "Ajukan Peminjaman",
      description: `Lengkapi detail peminjaman ${item.item_name}.`,
      body: `
        <div class="alert" style="margin-bottom:17px">${icon("info")}<div><strong>${escapeHTML(item.item_name)}</strong><br><span>Sisa stok tersedia saat ini: <strong>${item.quantity} barang</strong>. Stok akan langsung berkurang setelah pengajuan berhasil diajukan. Pengajuan tidak dapat melebihi sisa stok yang tersedia.</span></div></div>
        <form id="borrow-form" novalidate>
          <input type="hidden" name="id_item" value="${escapeAttribute(item.id_item)}">
          <div class="form-row">
            <div class="form-group"><label class="form-label required" for="institution-name">Instansi / Fakultas</label><input class="form-control" id="institution-name" name="institution_name" type="text" value="${escapeAttribute(user.organization_name || "")}" placeholder="Contoh: FASILKOM / Fakultas Ilmu Komputer"><p class="field-error" data-error-for="institution_name"></p></div>
            <div class="form-group"><label class="form-label" id="org-label" for="organization-name">Organisasi <span id="org-flag" class="text-muted" style="font-size:0.78rem">(opsional untuk FASILKOM)</span></label><input class="form-control" id="organization-name" name="organization_name" type="text" placeholder="Contoh: UKM O-MACO / HIMATIF"><p class="field-error" data-error-for="organization_name"></p></div>
          </div>
          <div id="org-hint" class="field-hint" style="margin-top:-8px;margin-bottom:14px"></div>
          <div class="form-row">
            <div class="form-group"><label class="form-label required" for="borrower-nim">NIM Peminjam</label><input class="form-control" id="borrower-nim" name="nim" type="text" value="${escapeAttribute(user.nim || "232410101050")}" placeholder="Nomor Induk Mahasiswa"></div>
            <div class="form-group"><label class="form-label required" for="borrower-phone">No. HP / WhatsApp</label><input class="form-control" id="borrower-phone" name="phone" type="tel" value="${escapeAttribute(user.phone || "081234567890")}" placeholder="08xxxxxxxxxx"></div>
          </div>
          <div class="form-group"><label class="form-label required" for="borrow-purpose">Tujuan Peminjaman</label><input class="form-control" id="borrow-purpose" name="purpose" type="text" value="Keperluan latihan rutin dan operasional UKM-O MACO" placeholder="Contoh: Latihan Rutin Futsal / Turnamen Fasilkom"><p class="field-error" data-error-for="purpose"></p></div>
          <div class="form-group"><label class="form-label required" for="borrow-quantity">Jumlah barang (Maksimal: ${item.quantity})</label><input class="form-control" id="borrow-quantity" name="quantity" type="number" min="1" max="${item.quantity}" value="1"><p class="field-error" data-error-for="quantity"></p></div>
          <div class="form-row">
            <div class="form-group"><label class="form-label required" for="borrowing-date">Tanggal pinjam</label><input class="form-control" id="borrowing-date" name="borrowing_date" type="date" min="${todayISO()}" value="${todayISO()}"><p class="field-error" data-error-for="borrowing_date"></p></div>
            <div class="form-group"><label class="form-label required" for="return-date">Tanggal kembali</label><input class="form-control" id="return-date" name="return_date" type="date" min="${todayISO()}" value="${tomorrowISO()}"><p class="field-error" data-error-for="return_date"></p></div>
          </div>
          <p class="field-hint">Pengajuan akan ditinjau langsung oleh Ketua Umum sebelum barang dapat diambil dan digunakan.</p>
        </form>`,
      footer: `<button class="btn btn-secondary" type="button" data-modal-close>Batalkan</button><button class="btn btn-primary" type="button" data-submit-borrow>${icon("clipboard")} Ajukan Peminjaman</button>`
    });

    const form = modal.element.querySelector("#borrow-form");
    const borrowingDate = form.elements.borrowing_date;
    const returnDate = form.elements.return_date;
    const institutionInput = form.elements.institution_name;
    const organizationInput = form.elements.organization_name;
    const orgLabel = form.querySelector("#org-label");
    const orgFlag = form.querySelector("#org-flag");
    const orgHint = form.querySelector("#org-hint");

    function syncOrgRule() {
      const isFas = isFasilkomInstitution(institutionInput.value);
      if (isFas) {
        orgLabel.classList.remove("required");
        orgFlag.className = "text-muted";
        orgFlag.textContent = "(opsional untuk FASILKOM)";
        organizationInput.placeholder = "Contoh: UKM O-MACO (kosongkan jika individu)";
        orgHint.innerHTML = "💡 <strong>FASILKOM:</strong> Peminjam dari Fasilkom dapat meminjam sebagai <strong>individu</strong> (organisasi tidak wajib diisi) maupun atas nama <strong>organisasi</strong>.";
      } else {
        orgLabel.classList.add("required");
        orgFlag.className = "text-danger font-semibold";
        orgFlag.textContent = "(wajib diisi untuk luar FASILKOM)";
        organizationInput.placeholder = "Nama Organisasi / UKM peminjam wajib diisi";
        orgHint.innerHTML = "⚠️ <strong>Di luar FASILKOM:</strong> Peminjam dari fakultas/instansi selain Fasilkom <strong>wajib</strong> mengisi kolom organisasi.";
      }
    }

    institutionInput.addEventListener("input", syncOrgRule);
    syncOrgRule();

    borrowingDate.addEventListener("change", () => { returnDate.min = borrowingDate.value || todayISO(); });
    modal.element.querySelector("[data-submit-borrow]").addEventListener("click", () => {
      clearFormErrors(form);
      const values = formValues(form);
      const errors = validateDateRange(values.borrowing_date, values.return_date);
      const currentStock = getItems().find((entry) => entry.id_item === item.id_item)?.quantity ?? item.quantity;
      const quantityError = validateQuantity(values.quantity, currentStock);
      if (quantityError) errors.quantity = quantityError;
      if (!values.institution_name?.trim()) {
        errors.institution_name = "Instansi/fakultas wajib diisi.";
      } else if (!isFasilkomInstitution(values.institution_name) && !values.organization_name?.trim()) {
        errors.organization_name = "Peminjam di luar FASILKOM wajib mengisi nama organisasi.";
      }
      if (Object.keys(errors).length) {
        showFormErrors(form, errors);
        return;
      }
      try {
        createBorrowing(values);
        modal.close();
        renderItems();
        const remaining = getItems().find((entry) => entry.id_item === item.id_item)?.quantity ?? 0;
        showToast(`Pengajuan berhasil dibuat. Stok ${item.item_name} berkurang dan tersisa ${remaining} barang.`);
      } catch (error) {
        showToast(error.message, "error");
      }
    });
  }

  function itemFormBody(item = null) {
    return `<form id="item-form" novalidate>
      <div class="form-group"><label class="form-label required" for="item-name">Nama barang</label><input class="form-control" id="item-name" name="item_name" type="text" value="${escapeAttribute(item?.item_name || "")}" placeholder="Contoh: Bola Basket"><p class="field-error" data-error-for="item_name"></p></div>
      <div class="form-row">
        <div class="form-group"><label class="form-label required" for="item-quantity">Jumlah stok</label><input class="form-control" id="item-quantity" name="quantity" type="number" min="0" value="${item !== null && item !== undefined ? item.quantity : 1}"><p class="field-hint">Masukkan jumlah unit stok yang tersedia untuk dipinjam.</p><p class="field-error" data-error-for="quantity"></p></div>
      </div>
      <div class="form-group"><label class="form-label required" for="item-status">Status</label><select class="form-control" id="item-status" name="status"><option value="Available" ${item?.status !== "Unavailable" ? "selected" : ""}>Tersedia</option><option value="Unavailable" ${item?.status === "Unavailable" ? "selected" : ""}>Tidak tersedia</option></select><p class="field-error" data-error-for="status"></p></div>
      <div class="form-group"><label class="form-label required" for="item-description">Deskripsi</label><textarea class="form-control" id="item-description" name="description" placeholder="Jelaskan kegunaan dan informasi barang">${escapeHTML(item?.description || "")}</textarea><p class="field-error" data-error-for="description"></p></div>
    </form>`;
  }

  function showItemForm(item = null) {
    const modal = openModal({
      title: item ? "Ubah Data Barang" : "Tambah Barang Baru",
      description: item ? "Pastikan informasi inventaris tetap akurat." : "Masukkan informasi barang yang akan ditambahkan.",
      body: itemFormBody(item),
      footer: `<button class="btn btn-secondary" type="button" data-modal-close>Batal</button><button class="btn btn-primary" type="button" data-save-item>${item ? "Simpan Perubahan" : "Tambah Barang"}</button>`
    });
    const form = modal.element.querySelector("#item-form");
    modal.element.querySelector("[data-save-item]").addEventListener("click", () => {
      clearFormErrors(form);
      const values = formValues(form);
      const errors = {};
      if (!values.item_name.trim()) errors.item_name = "Nama barang wajib diisi.";
      if (values.quantity === "" || !Number.isInteger(Number(values.quantity)) || Number(values.quantity) < 0) errors.quantity = "Jumlah stok minimal 0.";
      if (!values.description.trim()) errors.description = "Deskripsi barang wajib diisi.";
      if (Object.keys(errors).length) {
        showFormErrors(form, errors);
        return;
      }
      try {
        if (item) updateItem(item.id_item, values);
        else createItem(values);
        modal.close();
        renderItems();
        showToast(item ? "Data barang berhasil diperbarui." : "Barang berhasil ditambahkan.");
      } catch (error) {
        showToast(error.message, "error");
      }
    });
  }

  content.querySelector("[data-catalog-search]").addEventListener("input", (event) => {
    state.search = event.target.value;
    renderItems();
  });
  content.querySelector("[data-status-filter]").addEventListener("change", (event) => {
    state.status = event.target.value;
    renderItems();
  });

  content.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-action]");
    if (!button || button.disabled) return;
    const action = button.dataset.action;
    const item = button.dataset.id ? findItem(button.dataset.id) : null;
    if (action === "add") showItemForm();
    if (!item) return;
    if (action === "detail") showDetail(item);
    if (action === "borrow") showBorrowForm(item);
    if (action === "edit") showItemForm(item);
    if (action === "toggle") {
      const confirmed = await confirmDialog({
        title: "Ubah status barang?",
        message: `${item.item_name} akan diubah menjadi ${item.status === "Available" ? "Tidak Tersedia" : "Tersedia"}.`,
        confirmText: "Yakin, ubah status"
      });
      if (!confirmed) return;
      try {
        toggleItemStatus(item.id_item);
        renderItems();
        showToast("Status barang berhasil diubah.");
      } catch (error) { showToast(error.message, "error"); }
    }
    if (action === "delete") {
      const confirmed = await confirmDialog({
        title: "Hapus barang?",
        message: `${item.item_name} akan disembunyikan dari katalog. Data historis tetap tersimpan.`,
        confirmText: "Yakin, hapus",
        danger: true
      });
      if (!confirmed) return;
      try {
        softDeleteItem(item.id_item);
        renderItems();
        showToast("Barang berhasil dihapus dari katalog.");
      } catch (error) { showToast(error.message, "error"); }
    }
  });

  renderItems();
  const refreshCatalog = () => {
    const banner = content.querySelector("#catalog-sanction-banner");
    if (banner && role === "peminjam") banner.innerHTML = sanctionBannerHTML(getUserSanctionSummary(user.id_account));
    renderItems();
  };
  window.addEventListener("incomend:datachange", refreshCatalog);
  window.addEventListener("storage", refreshCatalog);
}
