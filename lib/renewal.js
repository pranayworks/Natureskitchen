// Plan renewal helpers shared by the team console, the reminder job and tests.
import { indiaToday } from "@/lib/dates";

export const REMIND_DAYS = 3; // remind this many days before the plan ends

// Days from today until the plan ends: 0 = ends today, negative = already ended.
export function daysLeft(paidUntil, today = indiaToday()) {
  if (!paidUntil) return null;
  return Math.round((Date.parse(`${paidUntil}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400000);
}

export const niceDate = (d) => (d ? new Date(`${d}T12:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "");

export function whenText(days) {
  if (days === null) return "";
  if (days > 1) return `ends in ${days} days`;
  if (days === 1) return "ends tomorrow";
  if (days === 0) return "ends today";
  return days === -1 ? "ended yesterday" : `ended ${-days} days ago`;
}

// Clients that need a renewal reminder: plan ends within REMIND_DAYS, or ended in the last `overdueDays` days.
// Paused shops are left out (they are already stopped).
export function renewalsDue(shops, today = indiaToday(), overdueDays = 30) {
  return shops
    .filter((s) => !s.suspended && s.paid_until)
    .map((s) => ({ ...s, days_left: daysLeft(s.paid_until, today), reminded: !!s.renewal_reminded_for && s.renewal_reminded_for === s.paid_until }))
    .filter((s) => s.days_left <= REMIND_DAYS && s.days_left >= -overdueDays)
    .sort((a, b) => a.days_left - b.days_left);
}

// The WhatsApp message the team sends (or the automatic one, if Meta WhatsApp is set up).
export function renewalMessage(s, contact = "") {
  const days = daysLeft(s.paid_until);
  const amount = s.plan_amount ? `₹${Number(s.plan_amount).toLocaleString("en-IN")}` : "";
  const lead = days >= 0
    ? `your Paytoken plan ${whenText(days)} (${niceDate(s.paid_until)}).`
    : `your Paytoken plan ${whenText(days)} (${niceDate(s.paid_until)}). QR orders may be paused soon.`;
  return [
    `Hi ${s.name}, this is Paytoken 🙏`,
    `Just a reminder: ${lead}`,
    amount ? `To keep QR orders running, please renew${s.plan_name ? ` the ${s.plan_name} plan` : ""}: ${amount}${s.plan_name ? "" : " a month"}.` : "Please renew to keep QR orders running.",
    "You can pay by UPI and send us the screenshot here. Thank you!",
    contact ? `– Team Paytoken, ${contact}` : "– Team Paytoken",
  ].join("\n");
}

// Check-in message for a shop that stopped taking QR orders.
export function checkInMessage(s, idleDays) {
  return [
    `Hi ${s.name}, this is Paytoken 🙏`,
    idleDays ? `We noticed no QR orders in the last ${idleDays} days.` : "We noticed QR orders haven't started yet.",
    "Is the QR poster still at the counter, and is everything working? We can visit and help your staff for free.",
  ].join("\n");
}

// Invoice number shown on bills: PT-2026-0007.
export const invoiceNo = (p) => `PT-${String(p.paid_on || "").slice(0, 4)}-${String(p.invoice_seq ?? 0).padStart(4, "0")}`;

// Days since the shop's last real (non-test) order; null when it never had one.
export function idleDays(lastOrderAt, now = Date.now()) {
  if (!lastOrderAt) return null;
  return Math.floor((now - Date.parse(lastOrderAt)) / 86400000);
}
