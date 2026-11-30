import { initLayout, pageHeading, updateNotificationCount } from "../components/layout.js";
import { getNotifications, markAllNotificationsRead, markNotificationRead } from "../services/api.js";
import { emptyState, escapeAttribute, escapeHTML, formatDateTime, icon, openModal, showToast } from "../utils/ui.js";

const layout = initLayout({ title: "Notifikasi", active: "notifications", expectedRole: "any" });

if (layout) {
  const { content } = layout;
  const state = { filter: "all" };

  content.innerHTML = `
    ${pageHeading("Notifikasi", "Pembaruan status dan aktivitas penting akun Anda.", `<button class="btn btn-secondary" type="button" data-mark-all>${icon("check")} Tandai semua dibaca</button>`)}
    <div class="segmented-tabs" role="tablist" style="margin-bottom:18px"><button class="tab-button active" type="button" data-filter="all">Semua</button><button class="tab-button" type="button" data-filter="unread">Belum Dibaca</button></div>
    <section class="card notification-list" id="notification-list"></section>`;

  const list = content.querySelector("#notification-list");

  function data() {
    const notifications = getNotifications();
    return state.filter === "unread" ? notifications.filter((entry) => entry.status !== "Dibaca") : notifications;
  }

  function render() {
    const notifications = data();
    const markAll = content.querySelector("[data-mark-all]");
    markAll.disabled = !getNotifications().some((entry) => entry.status !== "Dibaca");
    if (!notifications.length) {
      list.innerHTML = emptyState({
        iconName: "bell",
        title: state.filter === "unread" ? "Semua sudah dibaca" : "Belum ada notifikasi",
        message: state.filter === "unread" ? "Tidak ada notifikasi baru yang perlu diperiksa." : "Pembaruan persetujuan dan pengembalian akan muncul di sini."
      });
      return;
    }
    list.innerHTML = notifications.map((notification) => `
      <article class="notification-item${notification.status !== "Dibaca" ? " unread" : ""}" tabindex="0" role="button" data-notification="${escapeAttribute(notification.id_notification)}">
        <span class="notification-icon">${icon("mail")}</span>
        <div><p class="notification-title">${notification.status !== "Dibaca" ? '<span class="unread-dot"></span>' : ""}${escapeHTML(notification.title)}</p><p class="notification-message">${escapeHTML(notification.message)}</p></div>
        <time class="notification-time">${formatDateTime(notification.date)}</time>
      </article>`).join("");
  }

  function openNotification(notification) {
    if (notification.status !== "Dibaca") {
      markNotificationRead(notification.id_notification);
      updateNotificationCount();
      render();
    }
    openModal({
      title: notification.title,
      description: formatDateTime(notification.date),
      body: `<div class="notification-icon" style="margin-bottom:15px">${icon("mail")}</div><p class="mb-0">${escapeHTML(notification.message)}</p>`,
      footer: `<button class="btn btn-primary" type="button" data-modal-close>Selesai</button>`
    });
  }

  content.querySelectorAll("[data-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      content.querySelectorAll("[data-filter]").forEach((entry) => entry.classList.toggle("active", entry === button));
      state.filter = button.dataset.filter;
      render();
    });
  });
  content.querySelector("[data-mark-all]").addEventListener("click", () => {
    const count = markAllNotificationsRead();
    render();
    updateNotificationCount();
    if (count) showToast(`${count} notifikasi ditandai sudah dibaca.`);
  });
  list.addEventListener("click", (event) => {
    const item = event.target.closest("[data-notification]");
    if (!item) return;
    const notification = getNotifications().find((entry) => entry.id_notification === item.dataset.notification);
    if (notification) openNotification(notification);
  });
  list.addEventListener("keydown", (event) => {
    if (!["Enter", " "].includes(event.key)) return;
    const item = event.target.closest("[data-notification]");
    if (!item) return;
    event.preventDefault();
    const notification = getNotifications().find((entry) => entry.id_notification === item.dataset.notification);
    if (notification) openNotification(notification);
  });
  render();
}
