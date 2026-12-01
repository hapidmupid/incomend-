const ICON_PATHS = {
  logo: '<path d="M6 4.5h12v15H6z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  home: '<path d="m3 11 9-8 9 8"/><path d="M5 10v10h14V10M9 20v-6h6v6"/>',
  catalog: '<path d="M4 5.5 12 2l8 3.5v13L12 22l-8-3.5z"/><path d="M12 22V9M4.5 5.5 12 9l7.5-3.5"/>',
  clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2M8 9h8M8 13h8M8 17h5"/>',
  history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
  logout: '<path d="M10 17l5-5-5-5M15 12H3"/><path d="M14 3h7v18h-7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z"/>',
  trash: '<path d="M3 6h18M8 6V3h8v3M6 6l1 15h10l1-15M10 10v7M14 10v7"/>',
  toggle: '<rect x="2" y="7" width="20" height="10" rx="5"/><circle cx="9" cy="12" r="3"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
  rotate: '<path d="M20 7v5h-5"/><path d="M19 12a7 7 0 1 1-2-5l3 3"/>',
  file: '<path d="M6 2h8l4 4v16H6z"/><path d="M14 2v5h5M9 13h6M9 17h6"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  return: '<path d="m9 14-4-4 4-4"/><path d="M5 10h9a5 5 0 0 1 5 5v3"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  alert: '<path d="M12 3 2 21h20L12 3Z"/><path d="M12 9v5M12 18h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  shield: '<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-5"/>',
  arrowRight: '<path d="M5 12h14M14 7l5 5-5 5"/>',
  arrowLeft: '<path d="M19 12H5M10 7l-5 5 5 5"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  building: '<path d="M3 21h18M6 21V7l6-4 6 4v14M9 10h1M14 10h1M9 14h1M14 14h1M11 21v-4h2v4"/>',
  at: '<circle cx="12" cy="12" r="9"/><path d="M16 12v-1a4 4 0 1 0-1.2 2.9c.8.7 2.2.6 3.2-.2"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  package: '<path d="M21 8 12 3 3 8l9 5z"/><path d="m3 8 9 5 9-5v9l-9 5-9-5zM12 13v9"/>',
  inbox: '<path d="M4 4h16l2 12h-6l-2 3h-4l-2-3H2z"/><path d="M2 16h6M16 16h6"/>',
  print: '<path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v8H6z"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3M14 9l3 3"/>',
  filter: '<path d="M4 5h16M7 12h10M10 19h4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'
};

export function icon(name, className = "") {
  const paths = ICON_PATHS[name] || ICON_PATHS.info;
  return `<svg class="${escapeAttribute(className)}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
}

export function escapeHTML(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export function escapeAttribute(value) {
  return escapeHTML(value).replaceAll("`", "&#096;");
}

export function initials(name) {
  return String(name || "IN")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

export function formatDate(value, options = {}) {
  if (!value) return "—";
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: options.short ? "short" : "long",
    year: "numeric"
  }).format(date);
}

export function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(date);
}

export const STATUS_LABELS = Object.freeze({
  Available: "Tersedia",
  Unavailable: "Tidak Tersedia",
  Deleted: "Dihapus",
  Pending: "Menunggu Persetujuan",
  Approved: "Disetujui",
  Rejected: "Ditolak",
  Cancelled: "Dibatalkan",
  Returned: "Menunggu Validasi",
  Validated: "Selesai",
  "Waiting Validation": "Menunggu Validasi",
  Active: "Aktif",
  Blacklisted: "Blacklist",
  Blacklist: "Blacklist",
  Warning: "Peringatan",
  Replacement: "Wajib Ganti Barang",
  Resolved: "Selesai"
});

export function statusLabel(status) {
  return STATUS_LABELS[status] || status || "—";
}

export function statusClass(status) {
  return String(status || "")
    .toLowerCase()
    .replaceAll(" ", "-");
}

export function statusBadge(status) {
  return `<span class="badge badge-${escapeAttribute(statusClass(status))}">${escapeHTML(statusLabel(status))}</span>`;
}

export function itemEmoji(name) {
  const value = String(name || "").toLowerCase();
  if (value.includes("bola basket")) return "🏀";
  if (value.includes("voli")) return "🏐";
  if (value.includes("badminton") || value.includes("raket")) return "🏸";
  if (value.includes("tenis")) return "🎾";
  if (value.includes("futsal") || value.includes("sepak")) return "⚽";
  if (value.includes("rompi") || value.includes("jersey")) return "👕";
  if (value.includes("cone") || value.includes("kerucut")) return "🔶";
  return "🎽";
}

export function showToast(message, type = "success", title = "") {
  let region = document.querySelector(".toast-region");
  if (!region) {
    region = document.createElement("div");
    region.className = "toast-region";
    region.setAttribute("aria-live", "polite");
    document.body.append(region);
  }

  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  const iconName = type === "error" ? "alert" : type === "warning" ? "info" : "checkCircle";
  const fallbackTitle = type === "error" ? "Terjadi kesalahan" : type === "warning" ? "Perhatian" : "Berhasil";
  toast.innerHTML = `${icon(iconName, "toast-icon")}<div><p class="toast-title">${escapeHTML(title || fallbackTitle)}</p><p class="toast-message">${escapeHTML(message)}</p></div>`;
  region.append(toast);

  const dismiss = () => {
    if (!toast.isConnected) return;
    toast.classList.add("is-leaving");
    window.setTimeout(() => toast.remove(), 190);
  };
  window.setTimeout(dismiss, 3500);
  return toast;
}

export function openModal({ title, description = "", body = "", footer = "", large = false, onOpen = null }) {
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  overlay.setAttribute("role", "presentation");
  overlay.innerHTML = `
    <section class="modal${large ? " modal-lg" : ""}" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <header class="modal-header">
        <div>
          <h2 id="modal-title">${escapeHTML(title)}</h2>
          ${description ? `<p>${escapeHTML(description)}</p>` : ""}
        </div>
        <button class="modal-close" type="button" data-modal-close aria-label="Tutup modal">${icon("x")}</button>
      </header>
      <div class="modal-body">${body}</div>
      ${footer ? `<footer class="modal-footer">${footer}</footer>` : ""}
    </section>`;

  const close = () => {
    overlay.remove();
    if (!document.querySelector(".modal-overlay")) document.body.classList.remove("modal-open");
  };

  overlay.addEventListener("click", (event) => {
    if (event.target === overlay || event.target.closest("[data-modal-close]")) close();
  });
  overlay.addEventListener("keydown", (event) => {
    if (event.key === "Escape") close();
  });
  document.body.classList.add("modal-open");
  document.body.append(overlay);
  const firstFocusable = overlay.querySelector("input, select, textarea, button");
  window.setTimeout(() => firstFocusable?.focus(), 0);
  if (typeof onOpen === "function") onOpen(overlay, close);
  return { element: overlay, close };
}

export function confirmDialog({
  title = "Konfirmasi tindakan",
  message,
  confirmText = "Yakin",
  cancelText = "Tidak",
  danger = false,
  reasonLabel = "",
  reasonPlaceholder = "Tuliskan alasan...",
  reasonRequired = false,
  defaultReason = ""
}) {
  return new Promise((resolve) => {
    const reasonField = reasonLabel ? `
      <div class="form-group" style="margin-top:16px;margin-bottom:0">
        <label class="form-label${reasonRequired ? " required" : ""}" for="confirm-reason">${escapeHTML(reasonLabel)}</label>
        <textarea class="form-control" id="confirm-reason" placeholder="${escapeAttribute(reasonPlaceholder)}">${escapeHTML(defaultReason)}</textarea>
        <p class="field-error" data-reason-error></p>
      </div>` : "";

    const modal = openModal({
      title,
      body: `
        <div class="confirm-symbol${danger ? " danger" : ""}">${icon(danger ? "alert" : "info")}</div>
        <p class="mb-0">${escapeHTML(message)}</p>
        ${reasonField}`,
      footer: `
        <button type="button" class="btn btn-secondary" data-confirm-cancel>${escapeHTML(cancelText)}</button>
        <button type="button" class="btn ${danger ? "btn-danger" : "btn-primary"}" data-confirm-ok>${escapeHTML(confirmText)}</button>`
    });

    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      modal.close();
      resolve(value);
    };

    modal.element.querySelector("[data-confirm-cancel]").addEventListener("click", () => finish(null));
    modal.element.querySelector("[data-modal-close]").addEventListener("click", () => finish(null));
    modal.element.addEventListener("click", (event) => {
      if (event.target === modal.element) finish(null);
    });
    modal.element.addEventListener("keydown", (event) => {
      if (event.key === "Escape") finish(null);
    });
    modal.element.querySelector("[data-confirm-ok]").addEventListener("click", () => {
      const textarea = modal.element.querySelector("#confirm-reason");
      const value = textarea?.value.trim() || "";
      if (reasonRequired && !value) {
        textarea.classList.add("is-invalid");
        modal.element.querySelector("[data-reason-error]").textContent = `${reasonLabel} wajib diisi.`;
        textarea.focus();
        return;
      }
      finish(reasonLabel ? value : true);
    });
  });
}

export function clearFormErrors(form) {
  form.querySelectorAll(".is-invalid").forEach((field) => field.classList.remove("is-invalid"));
  form.querySelectorAll("[data-error-for]").forEach((element) => { element.textContent = ""; });
}

export function showFormErrors(form, errors) {
  clearFormErrors(form);
  Object.entries(errors).forEach(([fieldName, message]) => {
    const field = form.elements.namedItem(fieldName);
    if (field?.classList) field.classList.add("is-invalid");
    const error = form.querySelector(`[data-error-for="${CSS.escape(fieldName)}"]`);
    if (error) error.textContent = message;
  });
  const firstInvalid = form.querySelector(".is-invalid");
  firstInvalid?.focus();
}

export function emptyState({ iconName = "inbox", title, message, action = "" }) {
  return `<div class="empty-state"><div class="empty-state-inner"><div class="empty-icon">${icon(iconName)}</div><h3>${escapeHTML(title)}</h3><p>${escapeHTML(message)}</p>${action}</div></div>`;
}

export function borrowingNumber(id) {
  return `#${String(id || "").replace(/^BRW-/, "").slice(-10).toUpperCase()}`;
}

export function sanctionBannerHTML(summary) {
  if (!summary) return "";
  const parts = [];
  if (summary.isBlacklisted) {
    const latest = summary.activeBlacklist[0];
    parts.push(`<div class="alert alert-danger" style="margin-bottom:18px">${icon("alert")}<div><strong>Akun Berstatus Blacklist</strong><br>${escapeHTML(latest?.note || "Akun Anda diblokir otomatis akibat keterlambatan pengembalian dan tidak dapat mengajukan peminjaman baru. Hubungi pengurus Sarpras atau Ketum.")}</div></div>`);
  }
  if (summary.activeReplacements?.length) {
    const items = summary.activeReplacements.map((entry) => `${entry.quantity} ${entry.item_name} (batas ${formatDate(entry.due_date, { short: true })})`).join(", ");
    parts.push(`<div class="alert alert-danger" style="margin-bottom:18px">${icon("alert")}<div><strong>Kewajiban Penggantian Barang (Kerusakan Berat)</strong><br>Anda wajib mengganti barang yang rusak berat: <strong>${escapeHTML(items)}</strong>. Penggantian <strong>harus berupa barang yang sesuai</strong> dengan yang dipinjam (<strong>tidak menggunakan uang</strong>). Peminjaman baru dikunci hingga Sarpras mengonfirmasi penggantian.</div></div>`);
  }
  if (summary.activeWarnings?.length) {
    parts.push(`<div class="alert alert-warning" style="margin-bottom:18px">${icon("info")}<div><strong>Catatan Peringatan (${summary.activeWarnings.length})</strong><br>${escapeHTML(summary.activeWarnings[0].note)}</div></div>`);
  }
  return parts.join("");
}
