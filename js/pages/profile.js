import { initLayout, pageHeading, roleLabel } from "../components/layout.js";
import { getUserSanctionSummary, updateOwnProfile } from "../services/api.js";
import { logout, setFlash, urlFor } from "../services/auth.js";
import { formValues, validateAccount } from "../utils/validator.js";
import { confirmDialog, escapeAttribute, escapeHTML, formatDate, icon, initials, sanctionBannerHTML, showFormErrors, showToast, statusBadge } from "../utils/ui.js";

const role = document.body.dataset.role;
const layout = initLayout({ title: "Profil Saya", active: "profile", expectedRole: role });

if (layout) {
  const { user, content } = layout;
  const sanctionSummary = role === "peminjam" ? getUserSanctionSummary(user.id_account) : null;

  content.innerHTML = `
    ${pageHeading("Profil Saya", "Lihat dan perbarui informasi akun yang digunakan di Incomend.")}
    ${sanctionBannerHTML(sanctionSummary)}
    <div class="two-column">
      <section class="card">
        <div class="card-header"><div><h2>Informasi Akun</h2><p class="text-muted text-sm mb-0">Pastikan data Anda selalu akurat.</p></div></div>
        <div class="card-body">
          <form id="profile-form" novalidate>
            <div class="form-group"><label class="form-label required" for="profile-name">Nama lengkap</label><input class="form-control" id="profile-name" name="name" type="text" value="${escapeAttribute(user.name)}"><p class="field-error" data-error-for="name"></p></div>
            <div class="form-row">
              <div class="form-group"><label class="form-label required" for="profile-username">Username</label><input class="form-control" id="profile-username" name="username" type="text" value="${escapeAttribute(user.username)}"><p class="field-error" data-error-for="username"></p></div>
              <div class="form-group"><label class="form-label required" for="profile-email">Email</label><input class="form-control" id="profile-email" name="email" type="email" value="${escapeAttribute(user.email)}"><p class="field-error" data-error-for="email"></p></div>
            </div>
            <div class="form-group"><label class="form-label${role === "peminjam" ? " required" : ""}" for="profile-organization">Instansi / Fakultas</label><input class="form-control" id="profile-organization" name="organization_name" type="text" value="${escapeAttribute(user.organization_name || "")}"><p class="field-error" data-error-for="organization_name"></p></div>
            <div class="form-group"><label class="form-label" for="profile-password">Kata sandi baru</label><input class="form-control" id="profile-password" name="password" type="password" autocomplete="new-password" placeholder="Kosongkan jika tidak ingin mengganti"><p class="field-error" data-error-for="password"></p><p class="field-hint">Minimal 6 karakter jika ingin diubah.</p></div>
            <button class="btn btn-primary" type="submit">${icon("edit")} Simpan Perubahan</button>
          </form>
        </div>
      </section>

      <aside class="stack">
        <section class="card card-body">
          <div style="display:flex;gap:15px;align-items:center;margin-bottom:18px"><span class="profile-avatar">${escapeHTML(initials(user.name))}</span><div><h2 style="font-size:1.1rem;margin:0 0 3px">${escapeHTML(user.name)}</h2><span class="badge badge-approved">${escapeHTML(roleLabel(user.role))}</span></div></div>
          <dl class="detail-list" style="grid-template-columns:1fr">
            <div><dt>ID Akun</dt><dd>${escapeHTML(user.id_account)}</dd></div>
            <div><dt>Terdaftar sejak</dt><dd>${formatDate(user.created_at)}</dd></div>
            ${sanctionSummary ? `<div><dt>Status Akun</dt><dd>${statusBadge(sanctionSummary.accountStatus)}</dd></div>` : ""}
          </dl>
        </section>
        ${sanctionSummary?.allSanctions?.length ? `<section class="card card-body"><h3 style="font-size:1rem;margin-bottom:8px">Riwayat Sanksi</h3><div class="sanction-list">${sanctionSummary.allSanctions.map((entry) => `<div class="sanction-card"><div class="sanction-card-top">${statusBadge(entry.type)} ${statusBadge(entry.status)}</div><p>${escapeHTML(entry.note)}</p><div class="sanction-card-meta">${formatDate(entry.created_at, { short: true })}${entry.resolved_at ? ` · Selesai: ${escapeHTML(entry.resolution_note || "")}` : ""}</div></div>`).join("")}</div></section>` : ""}
        <section class="card card-body">
          <h3 style="font-size:1rem;margin-bottom:7px">Keamanan Sesi</h3>
          <p class="text-muted text-sm">Keluar dari akun jika Anda menggunakan perangkat bersama.</p>
          <button class="btn btn-danger-soft btn-block" type="button" data-profile-logout>${icon("logout")} Keluar dari Akun</button>
        </section>
      </aside>
    </div>`;

  const form = content.querySelector("#profile-form");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const values = formValues(form);
    const errors = validateAccount(values);
    if (role === "peminjam" && !values.organization_name.trim()) errors.organization_name = "Organisasi/instansi wajib diisi.";
    if (Object.keys(errors).length) { showFormErrors(form, errors); return; }

    const confirmed = await confirmDialog({
      title: "Simpan perubahan profil?",
      message: "Informasi akun Anda akan diperbarui menggunakan data pada formulir.",
      confirmText: "Yakin, simpan"
    });
    if (!confirmed) return;
    try {
      updateOwnProfile(values);
      setFlash("Profil berhasil diperbarui.");
      window.location.reload();
    } catch (error) { showToast(error.message, "error"); }
  });

  content.querySelector("[data-profile-logout]").addEventListener("click", async () => {
    const confirmed = await confirmDialog({
      title: "Keluar dari Incomend?",
      message: "Sesi aktif Anda akan diakhiri.",
      confirmText: "Yakin, keluar",
      danger: true
    });
    if (!confirmed) return;
    logout();
    window.location.href = urlFor("login.html");
  });
}
