import { getBorrowingsDetailed, getItems } from "../services/api.js";
import { dashboardUrl, getCurrentUser, urlFor } from "../services/auth.js";
import { icon } from "../utils/ui.js";

document.querySelectorAll("[data-icon]").forEach((element) => {
  element.innerHTML = icon(element.dataset.icon);
});

document.querySelectorAll("[data-current-year]").forEach((element) => {
  element.textContent = String(new Date().getFullYear());
});

function updateShowcase() {
  const items = getItems();
  const first = items[0];
  if (!first) return;
  const stockEl = document.querySelector("[data-showcase-stock]");
  if (stockEl) stockEl.textContent = String(first.quantity);
  const borrowedEl = document.querySelector("[data-showcase-borrowed]");
  if (borrowedEl) {
    const activeBorrowings = getBorrowingsDetailed().filter((b) => ["Pending", "Approved"].includes(b.status));
    const count = activeBorrowings.reduce((total, b) => {
      const d = b.details.find((entry) => entry.id_item === first.id_item);
      return total + (d ? Number(d.quantity) : 0);
    }, 0);
    borrowedEl.textContent = String(count);
  }
}

updateShowcase();
window.addEventListener("incomend:datachange", updateShowcase);
window.addEventListener("storage", updateShowcase);

const user = getCurrentUser();
if (user) {
  document.querySelectorAll("[data-session-cta]").forEach((link) => {
    link.href = dashboardUrl(user.role);
    link.querySelector("span")?.replaceChildren(document.createTextNode("Buka Dashboard"));
  });
  document.querySelectorAll("[data-guest-only]").forEach((element) => element.classList.add("hidden"));
} else {
  document.querySelectorAll("[data-login-link]").forEach((link) => { link.href = urlFor("login.html"); });
}
