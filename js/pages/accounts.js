import { initLayout, pageHeading, roleLabel } from "../components/layout.js";
import {
  getBorrowingsDetailed,
  getUserSanctionSummary,
  getUsersByRole,
  liftBorrowerBlacklist,
  resolveSanction,
  updateSarprasAccount
} from "../services/api.js";
import { formValues, validateAccount } from "../utils/validator.js";
import {
  confirmDialog,
  emptyState,
  escapeAttribute,
  escapeHTML,
  formatDate,
  icon,
  initials,
  openModal,
  showFormErrors,
  showToast,
  statusBadge
} from "../utils/ui.js";

const role = document.body.dataset.role;
const accountRole = document.body.dataset.accountRole;
const isSarprasAccount = accountRole === "sarpras";
const active = isSarprasAccount ? "sarpras-accounts" : "borrower-accounts";
const title = isSarprasAccount ? "Kelola Akun Sarpras" : "Data Peminjam";
const layout = initLayout({ title, active, expectedRole: role });

if (layout) {
  const { content } = layout;
  const state = { search: "" };

  content.innerHTML = `
    ${pageHeading(title, isSarprasAccount ? "Lihat dan perbarui informasi akun pengelola sarana dan prasarana." : "Lihat data akun peminjam yang terdaftar di Incomend.")}
    <section class="toolbar">
      <label class="search-field">${icon("search")}<span class="sr-only">Cari akun</span><input class="form-control" type="search" placeholder="Cari nama, username, atau organisasi..." data-search></label>
      <p class="text-muted text-sm mb-0" data-count></p>
    </section>
    <section class="card" id="account-list"></section>`;

  const list = content.querySelector("#account-list");

  function users() {
    return getUsersByRole(accountRole);
  }

  function filteredUsers() {
    const term = state.search.trim().toLowerCase();
    return users().filter((user) => !term || `${user.name} ${user.username} ${user.email} ${user.organization_name}`.toLowerCase().includes(term));
  }

  function borrowingStats(userId) {
    const records = getBorrowingsDetailed({ userId });
    return {
      total: records.length,
      active: records.filter((entry) => ["Pending", "Approved", "Returned"].includes(entry.status)).length,
      completed: records.filter((entry) => entry.status === "Validated").length
    };
  }

  function render() {
    const entries = filteredUsers();
    content.querySelector("[data-count]").textContent = `${entries.length} akun`;
    if (!entries.length) {
      list.innerHTML = emptyState({ iconName: "users", title: "Akun tidak ditemukan", message: state.search ? "Tidak ada akun yang cocok dengan pencarian." : "Belum ada akun pada peran ini." });
      return;
    }

    list.innerHTML = `<div class="table-responsive"><table class="data-table">
      <thead><tr><th>Pengguna</th><th>Username</th><th>Organisasi</th>${!isSarprasAccount ? "<th>Status Akun</th>" : ""}<th>Terdaftar</th><th>Aksi</th></tr></thead>
      <tbody>${entries.map((user) => {
        const summary = !isSarprasAccount ? getUserSanctionSummary(user.id_account) : null;
        const statusCell = !isSarprasAccount ? `<td><div style="display:flex;flex-wrap:wrap;gap:6px">${statusBadge(summary.accountStatus)}${summary.activeReplacements.length ? statusBadge("Replacement") : ""}${summary.activeWarnings.length ? `<span class="badge badge-warning">${summary.activeWarnings.length} Peringatan</span>` : ""}</div></td>` : "";
        return `<tr>
        <td><div class="user-cell"><span class="mini-avatar">${escapeHTML(initials(user.name))}</span><div><div class="table-primary">${escapeHTML(user.name)}</div><div class="table-secondary">${escapeHTML(user.email)}</div></div></div></td>
        <td>@${escapeHTML(user.username)}</td>
        <td>${escapeHTML(user.organization_name || "—")}</td>
        ${statusCell}
        <td>${formatDate(user.created_at, { short: true })}</td>
        <td><div class="table-actions"><button class="btn btn-secondary btn-sm" type="button" data-action="detail" data-id="${escapeAttribute(user.id_account)}">${icon("eye")} Detail</button>${role === "ketum" && isSarprasAccount ? `<button class="btn btn-soft btn-sm" type="button" data-action="edit" data-id="${escapeAttribute(user.id_account)}">${icon("edit")} Edit</button>` : ""}</div></td>
      </tr>`;
      }).join("")}</tbody>
    </table></div>`;
  }

  function showDetail(user) {
    const stats = accountRole === "peminjam" ? borrowingStats(user.id_account) : null;
    const summary = accountRole === "peminjam" ? getUserSanctionSummary(user.id_account) : null;
    const sanctionMarkup = summary ? `
      <div style="margin-top:20px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:10px">
          <h3 style="font-size:1rem;margin:0">Status &amp; Riwayat Sanksi</h3>
          <div style="display:flex;gap:8px;align-items:center">
            ${statusBadge(summary.accountStatus)}
            ${summary.isBlacklisted ? `<button class="btn btn-primary btn-sm" type="button" data-lift-blacklist>${icon("check")} Cabut Blacklist</button>` : ""}
          </div>
        </div>
        ${summary.allSanctions.length ? `<div class="sanction-list">${summary.allSanctions.map((entry) => `
          <div class="sanction-card">
            <div class="sanction-card-top">
              <div style="display:flex;gap:6px;flex-wrap:wrap">${statusBadge(entry.type)} ${statusBadge(entry.status)}</div>
              ${entry.status === "Active" && entry.type === "Replacement" ? `<button class="btn btn-primary btn-sm" type="button" data-resolve-replacement="${escapeAttribute(entry.id_sanction)}">${icon("check")} Konfirmasi Barang Diganti</button>` : ""}
            </div>
            <p>${escapeHTML(entry.note)}</p>
            <div class="sanction-card-meta">Dicatat: ${formatDate(entry.created_at, { short: true })}${entry.due_date ? ` · Batas ganti: ${formatDate(entry.due_date, { short: true })}` : ""}${entry.resolved_at ? ` · Diselesaikan oleh ${escapeHTML(entry.resolved_by || "Pengurus")} (${escapeHTML(entry.resolution_note || "")})` : ""}</div>
          </div>`).join("")}</div>` : `<p class="text-muted text-sm mb-0">Tidak ada catatan pelanggaran atau sanksi pada akun ini.</p>`}
      </div>` : "";

    const modal = openModal({
      title: "Detail Akun",
      description: `Informasi akun ${roleLabel(user.role)}.`,
      body: `
        <div style="display:flex;gap:16px;align-items:center;margin-bottom:20px"><span class="profile-avatar">${escapeHTML(initials(user.name))}</span><div><h3 style="margin:0 0 3px">${escapeHTML(user.name)}</h3><p class="text-muted text-sm mb-0">@${escapeHTML(user.username)} · ${escapeHTML(roleLabel(user.role))}</p></div></div>
        <dl class="detail-list">
          <div><dt>Email</dt><dd>${escapeHTML(user.email)}</dd></div>
          <div><dt>Organisasi</dt><dd>${escapeHTML(user.organization_name || "—")}</dd></div>
          <div><dt>ID Akun</dt><dd>${escapeHTML(user.id_account)}</dd></div>
          <div><dt>Terdaftar</dt><dd>${formatDate(user.created_at)}</dd></div>
        </dl>
        ${stats ? `<div class="stat-grid" style="grid-template-columns:repeat(3,1fr);margin-top:18px"><div class="card card-body"><p class="stat-label">Total</p><p class="stat-value" style="font-size:1.5rem">${stats.total}</p></div><div class="card card-body"><p class="stat-label">Aktif</p><p class="stat-value" style="font-size:1.5rem">${stats.active}</p></div><div class="card card-body"><p class="stat-label">Selesai</p><p class="stat-value" style="font-size:1.5rem">${stats.completed}</p></div></div>` : ""}
        ${sanctionMarkup}`,
      footer: `<button class="btn btn-secondary" type="button" data-modal-close>Tutup</button>`,
      large: Boolean(stats),
      onOpen: (overlay, close) => {
        overlay.querySelector("[data-lift-blacklist]")?.addEventListener("click", async () => {
          const note = await confirmDialog({
            title: "Cabut Status Blacklist?",
            message: `Akun ${user.name} akan diaktifkan kembali sehingga dapat meminjam barang.`,
            confirmText: "Yakin, pulihkan akun",
            reasonLabel: "Alasan / Catatan Pemulihan",
            reasonPlaceholder: "Contoh: Peminjam sudah menyelesaikan kewajiban dan berkomitmen tepat waktu",
            reasonRequired: true
          });
          if (!note) return;
          try {
            liftBorrowerBlacklist(user.id_account, note);
            close();
            render();
            showToast(`Status Blacklist ${user.name} telah dicabut.`);
          } catch (error) { showToast(error.message, "error"); }
        });

        overlay.querySelectorAll("[data-resolve-replacement]").forEach((btn) => {
          btn.addEventListener("click", async () => {
            const sanctionId = btn.dataset.resolveReplacement;
            const note = await confirmDialog({
              title: "Konfirmasi Penggantian Barang?",
              message: "Pastikan peminjam telah menyerahkan barang pengganti yang sesuai dengan barang yang dipinjam (bukan uang). Stok katalog akan dipulihkan otomatis.",
              confirmText: "Ya, barang sudah diganti",
              reasonLabel: "Catatan Barang Pengganti",
              reasonPlaceholder: "Contoh: Barang pengganti baru sudah diterima dalam kondisi baik",
              reasonRequired: true,
              defaultReason: "Barang pengganti sesuai jenis dan spesifikasi sudah diterima"
            });
            if (!note) return;
            try {
              resolveSanction(sanctionId, note);
              close();
              render();
              showToast("Penggantian barang dikonfirmasi dan stok telah dipulihkan.");
            } catch (error) { showToast(error.message, "error"); }
          });
        });
      }
    });
  }

  function showEdit(user) {
    const modal = openModal({
      title: "Ubah Akun Sarpras",
      description: "Perubahan akan langsung digunakan saat akun masuk kembali.",
      body: `<form id="account-form" novalidate>
        <div class="form-group"><label class="form-label required" for="account-name">Nama lengkap</label><input class="form-control" id="account-name" name="name" type="text" value="${escapeAttribute(user.name)}"><p class="field-error" data-error-for="name"></p></div>
        <div class="form-row">
          <div class="form-group"><label class="form-label required" for="account-username">Username</label><input class="form-control" id="account-username" name="username" type="text" value="${escapeAttribute(user.username)}"><p class="field-error" data-error-for="username"></p></div>
          <div class="form-group"><label class="form-label required" for="account-email">Email</label><input class="form-control" id="account-email" name="email" type="email" value="${escapeAttribute(user.email)}"><p class="field-error" data-error-for="email"></p></div>
        </div>
        <div class="form-group"><label class="form-label" for="account-organization">Organisasi</label><input class="form-control" id="account-organization" name="organization_name" type="text" value="${escapeAttribute(user.organization_name || "")}"><p class="field-error" data-error-for="organization_name"></p></div>
        <div class="form-group"><label class="form-label" for="account-password">Kata sandi baru</label><input class="form-control" id="account-password" name="password" type="password" placeholder="Kosongkan jika tidak diubah"><p class="field-error" data-error-for="password"></p></div>
      </form>`,
      footer: `<button class="btn btn-secondary" type="button" data-modal-close>Batal</button><button class="btn btn-primary" type="button" data-save>Simpan Perubahan</button>`
    });
    const form = modal.element.querySelector("#account-form");
    modal.element.querySelector("[data-save]").addEventListener("click", async () => {
      const values = formValues(form);
      const errors = validateAccount(values);
      if (Object.keys(errors).length) { showFormErrors(form, errors); return; }
      const confirmed = await confirmDialog({
        title: "Simpan perubahan akun?",
        message: `Data akun ${user.name} akan diperbarui.`,
        confirmText: "Yakin, simpan"
      });
      if (!confirmed) return;
      try {
        updateSarprasAccount(user.id_account, values);
        modal.close();
        render();
        showToast("Data akun Sarpras berhasil diperbarui.");
      } catch (error) { showToast(error.message, "error"); }
    });
  }

  content.querySelector("[data-search]").addEventListener("input", (event) => { state.search = event.target.value; render(); });
  list.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const user = users().find((entry) => entry.id_account === button.dataset.id);
    if (!user) return;
    if (button.dataset.action === "detail") showDetail(user);
    if (button.dataset.action === "edit") showEdit(user);
  });
  render();
}
