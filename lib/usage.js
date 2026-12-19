// How full the database and photo storage are, against the Supabase plan in use.
// SUPABASE_PLAN in Vercel: "free" (default) or "pro". Data sent to phones (egress) is only shown in Supabase's own Usage page.
const GB = 1024 ** 3, MB = 1024 ** 2;
export const PLAN_LIMITS = {
  free: { label: "Supabase Free", db: 500 * MB, files: 1 * GB },
  pro: { label: "Supabase Pro", db: 8 * GB, files: 100 * GB },
};

export const nice = (b) => (b >= GB ? `${(b / GB).toFixed(2)} GB` : `${Math.max(0, b / MB).toFixed(b < 10 * MB ? 1 : 0)} MB`);

export function usageReport(u, planKey = process.env.SUPABASE_PLAN) {
  const plan = PLAN_LIMITS[planKey === "pro" ? "pro" : "free"];
  const level = (pct) => (pct >= 90 ? "critical" : pct >= 70 ? "warn" : "ok");
  const dbPct = Math.round((u.db_bytes / plan.db) * 100);
  const filesPct = Math.round((u.files_bytes / plan.files) * 100);
  // Growth: orders in the last 30 days × about 1 KB each (measured 0.6 KB; rounded up for indexes and other tables).
  const perMonth = (u.orders_30d || 0) * 1024;
  const monthsLeft = perMonth > 0 ? Math.max(0, (plan.db - u.db_bytes) / perMonth) : null;
  return {
    plan: plan.label,
    db: { used: u.db_bytes, limit: plan.db, pct: dbPct, level: level(dbPct), text: `${nice(u.db_bytes)} of ${nice(plan.db)}` },
    files: { used: u.files_bytes, limit: plan.files, pct: filesPct, level: level(filesPct), text: `${nice(u.files_bytes)} of ${nice(plan.files)}` },
    orders: u.orders, orders30d: u.orders_30d, photos: u.photos, shops: u.shops,
    monthsLeft: monthsLeft === null ? null : Math.round(monthsLeft * 10) / 10,
    worst: [dbPct >= 90 || filesPct >= 90 ? "critical" : dbPct >= 70 || filesPct >= 70 ? "warn" : "ok"][0],
  };
}
