import { dashboardUrl, getCurrentUser, login, register, urlFor } from "../services/auth.js";
import { DEMO_ACCOUNTS } from "../config/seed.js";
import { formValues, isEmpty, validateAccount } from "../utils/validator.js";
import { clearFormErrors, icon, showFormErrors, showToast } from "../utils/ui.js";
import { openSOPModal } from "../services/sop.js";

document.querySelectorAll("[data-icon]").forEach((element) => {
  element.innerHTML = icon(element.dataset.icon);
});

document.querySelectorAll("[data-home-link]").forEach((link) => { link.href = urlFor("index.html"); });

document.querySelectorAll("[data-password-toggle]").forEach((button) => {
  button.addEventListener("click", () => {
    const input = document.querySelector(`#${button.dataset.passwordToggle}`);
    if (!input) return;
    const reveal = input.type === "password";
    input.type = reveal ? "text" : "password";
    button.innerHTML = icon(reveal ? "eye" : "lock");
    button.setAttribute("aria-label", reveal ? "Sembunyikan kata sandi" : "Tampilkan kata sandi");
  });
});

function setSubmitting(button, submitting, loadingText) {
  if (!button) return;
  if (!button.dataset.originalText) button.dataset.originalText = button.innerHTML;
  button.disabled = submitting;
  button.innerHTML = submitting ? `<span class="spinner" style="width:18px;height:18px;border-width:2px"></span>${loadingText}` : button.dataset.originalText;
}

const loginForm = document.querySelector("#login-form");
if (loginForm) {
  const demoContainer = document.querySelector("[data-demo-accounts]");
  if (demoContainer) {
    demoContainer.innerHTML = DEMO_ACCOUNTS.map((account) => `
      <button class="demo-account" type="button" data-demo-user="${account.username}" data-demo-password="${account.password}">
        <strong>${account.role}</strong><span>@${account.username}</span>
      </button>`).join("");
    demoContainer.querySelectorAll("[data-demo-user]").forEach((button) => {
      button.addEventListener("click", () => {
        loginForm.elements.identifier.value = button.dataset.demoUser;
        loginForm.elements.password.value = button.dataset.demoPassword;
        clearFormErrors(loginForm);
        loginForm.elements.identifier.focus();
      });
    });
  }

  loginForm.addEventListener("submit", (event) => {
    event.preventDefault();
    clearFormErrors(loginForm);
    const values = formValues(loginForm);
    const errors = {};
    if (isEmpty(values.identifier)) errors.identifier = "Username atau email wajib diisi.";
    if (isEmpty(values.password)) errors.password = "Kata sandi wajib diisi.";
    if (Object.keys(errors).length) {
      showFormErrors(loginForm, errors);
      return;
    }

    const submit = loginForm.querySelector("[type=submit]");
    setSubmitting(submit, true, "Memproses...");
    try {
      const user = login(values.identifier, values.password);
      showToast(`Selamat datang, ${user.name}.`);
      window.setTimeout(() => { window.location.href = dashboardUrl(user.role); }, 350);
    } catch (error) {
      showToast(error.message, "error");
      showFormErrors(loginForm, { identifier: error.message });
      setSubmitting(submit, false, "");
    }
  });
}

const registerForm = document.querySelector("#register-form");
if (registerForm) {
  registerForm.addEventListener("submit", (event) => {
    event.preventDefault();
    clearFormErrors(registerForm);
    const values = formValues(registerForm);
    const errors = validateAccount(values, { passwordRequired: true });
    if (values.terms !== "accepted") errors.terms = "Anda harus menyetujui ketentuan penggunaan.";
    if (Object.keys(errors).length) {
      showFormErrors(registerForm, errors);
      return;
    }

    const submit = registerForm.querySelector("[type=submit]");
    setSubmitting(submit, true, "Membuat akun...");
    try {
      const user = register(values);
      showToast("Akun berhasil dibuat. Silakan baca SOP & Ketentuan berikut.");
      openSOPModal({
        mustAccept: true,
        onAccepted: () => {
          showToast("Terima kasih! Selamat datang di Incomend.");
          window.setTimeout(() => { window.location.href = dashboardUrl(user.role); }, 300);
        }
      });
    } catch (error) {
      showToast(error.message, "error");
      if (/username/i.test(error.message)) showFormErrors(registerForm, { username: error.message });
      else if (/email/i.test(error.message)) showFormErrors(registerForm, { email: error.message });
      setSubmitting(submit, false, "");
    }
  });
}

const currentUser = getCurrentUser();
const sessionNotice = document.querySelector("[data-session-notice]");
if (currentUser && sessionNotice) {
  sessionNotice.classList.remove("hidden");
  sessionNotice.innerHTML = `Anda sedang masuk sebagai <strong>${currentUser.name}</strong>. <a href="${dashboardUrl(currentUser.role)}">Kembali ke dashboard</a>.`;
}
