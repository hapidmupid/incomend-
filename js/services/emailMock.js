import { createId, getAll, insert } from "./storage.js";

export function sendEmail({ idAccount, title, message }) {
  const user = getAll("users").find((entry) => entry.id_account === idAccount);
  if (!user) return null;

  const sentAt = new Date().toISOString();
  const notification = {
    id_notification: createId("NOTIF"),
    id_account: idAccount,
    title,
    message,
    date: sentAt,
    status: "Terkirim"
  };

  insert("notifications", notification);
  insert("email_logs", {
    id_email: createId("EMAIL"),
    id_account: idAccount,
    to: user.email,
    subject: title,
    message,
    date: sentAt,
    delivery: "Simulated"
  });

  return notification;
}

export function sendEmailToRole(role, { title, message }) {
  return getAll("users")
    .filter((user) => user.role === role)
    .map((user) => sendEmail({ idAccount: user.id_account, title, message }))
    .filter(Boolean);
}
