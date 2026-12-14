// Adds months to a YYYY-MM-DD date. 31 Jan + 1 month = 28/29 Feb (end-of-month safe).
export function addMonths(dateStr, months) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const target = new Date(Date.UTC(y, m - 1 + months, 1));
  const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d, last));
  return target.toISOString().slice(0, 10);
}

export const indiaToday = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

// "active" | "due" (ends within 5 days) | "overdue" | "none" (no plan date set)
export function planState(paidUntil, today = indiaToday()) {
  if (!paidUntil) return "none";
  if (paidUntil < today) return "overdue";
  const days = (new Date(paidUntil) - new Date(today)) / 86400000;
  return days <= 5 ? "due" : "active";
}

// "YYYY-MM-DD" + n days (calendar dates, no time zone shifts).
export function addDays(dateStr, days) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
