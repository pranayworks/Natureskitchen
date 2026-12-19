import { cleanFeatures } from "./features.js";

// Subscription plans. The real list (names, prices, features) lives in the database and is edited
// in the admin panel (Plans & pricing). DEFAULT_PLANS is only used until that database update is run.

export const DEFAULT_PLANS = [
  { key: "chai", name: "Chai", tagline: "For tea stalls and juice shops", monthly_price: null, yearly_price: null, setup_fee: null,
    features: ["QR menu in Telugu, Hindi and English", "UPI and cash-at-counter orders", "Token numbers and counter (KOT) screen", "Daily sales report", "Money straight to your bank", "Veg / non-veg filters and spice level"],
    badge: "", highlight: false, show_on_website: true, active: true, sort: 1, unlocks: [] },
  { key: "busy", name: "Busy shop", tagline: "For tiffin centres, bakeries and fast food", monthly_price: null, yearly_price: null, setup_fee: null,
    features: ["Everything in Chai", "Item options (less sugar, no onion…)", "Printed order slips", "Daily WhatsApp summary", "Busiest-hour and top-item reports", "Dine-in tables: table QR, running bill, GST bill, reservations", "Staff logins (manager, cashier, waiter, kitchen)", "Daily stock count", "Order for later"],
    badge: "Most popular", highlight: true, show_on_website: true, active: true, sort: 2, unlocks: ["options", "print", "wa_summary", "insights", "tables", "schedule", "staff", "stock"] },
  { key: "founding", name: "Founding shop", tagline: "Special price for our first 10 shops", monthly_price: null, yearly_price: null, setup_fee: null,
    features: ["Everything in Busy shop", "Price locked for life", "First month free"],
    badge: "First 10 shops", highlight: false, show_on_website: false, active: true, sort: 3, unlocks: ["options", "print", "wa_summary", "insights", "tables", "schedule", "staff", "stock"] },
];

export const CYCLES = { monthly: { label: "Monthly", months: 1, per: "month" }, yearly: { label: "Yearly", months: 12, per: "year" } };
export const PAYMENT_KINDS = { plan: "Plan", setup: "Setup fee", other: "Other" };

const hasPrice = (v) => v !== null && v !== undefined && v !== "";

// "Chai · Monthly": the name saved on a client's plan.
export const planTitle = (plan, cycle) => `${plan?.name || "Custom"} · ${CYCLES[cycle]?.label || "Monthly"}`;
// Price for the cycle, or null when the plan has no price set yet.
export const planPrice = (plan, cycle) => {
  if (!plan) return null;
  const v = cycle === "yearly" ? plan.yearly_price : plan.monthly_price;
  return hasPrice(v) ? Number(v) : null;
};
// The plan a saved name like "Busy shop · Yearly" belongs to.
export const planOf = (name = "", plans = []) => {
  const n = String(name).toLowerCase();
  return [...plans].sort((a, b) => b.name.length - a.name.length).find((p) => n.startsWith(p.name.toLowerCase())) || null;
};
// What a shop is worth per month, whatever its cycle (yearly ÷ 12), for income totals.
export const monthlyValue = (amount, cycle) => Math.round((Number(amount) || 0) / (cycle === "yearly" ? 12 : 1));
// "2 months free" when the yearly price is lower than 12 monthly payments.
export function yearlySaving(plan) {
  const m = planPrice(plan, "monthly"), y = planPrice(plan, "yearly");
  if (!m || !y || y >= m * 12) return null;
  const amount = m * 12 - y;
  const months = Math.round(amount / m);
  return { amount, months, text: months >= 1 ? `${months} month${months === 1 ? "" : "s"} free` : `Save ₹${amount.toLocaleString("en-IN")}` };
}

// Checks and tidies a plan sent from the admin panel. Returns { plan } or { error }.
export function cleanPlan(b = {}) {
  const text = (v, max) => String(v ?? "").replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
  const price = (v, max) => {
    if (!hasPrice(v)) return { v: null };
    const n = Number(v);
    return Number.isInteger(n) && n >= 0 && n <= max ? { v: n } : { error: true };
  };
  const name = text(b.name, 40);
  if (name.length < 2) return { error: "Give the plan a name" };
  const key = text(b.key || name, 40).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
  if (!/^[a-z0-9][a-z0-9-]{0,39}$/.test(key)) return { error: "Invalid plan name" };
  const m = price(b.monthly_price, 1000000), y = price(b.yearly_price, 10000000), s = price(b.setup_fee, 1000000);
  if (m.error || y.error || s.error) return { error: "Prices must be whole rupees (or left empty)" };
  const features = (Array.isArray(b.features) ? b.features : String(b.features || "").split("\n")).map((f) => text(f, 120)).filter(Boolean).slice(0, 15);
  return {
    plan: {
      key, name, tagline: text(b.tagline, 100), monthly_price: m.v, yearly_price: y.v, setup_fee: s.v, features,
      badge: text(b.badge, 30), highlight: !!b.highlight, show_on_website: b.show_on_website !== false, sort: Number.isInteger(b.sort) ? b.sort : 0,
      unlocks: cleanFeatures(b.unlocks),
    },
  };
}
