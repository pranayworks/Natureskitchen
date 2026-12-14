// Paytoken price list. Change prices here and every form, the Payments page and reminders follow.
export const SETUP_FEE = 999;

export const PLANS = {
  chai: { label: "Chai", for: "Tea stalls, juice shops", monthly: 299, yearly: 2999 },
  busy: { label: "Busy shop", for: "Tiffin centres, bakeries, fast food", monthly: 499, yearly: 4999 },
  founding: { label: "Founding shop", for: "First 10 shops, price locked for life", monthly: 199, yearly: 1990 },
};
export const PLAN_KEYS = Object.keys(PLANS);
export const CYCLES = { monthly: { label: "Monthly", months: 1 }, yearly: { label: "Yearly", months: 12 } };

// "Chai · Monthly" style name stored on the shop.
export const planTitle = (key, cycle) => `${PLANS[key]?.label || "Custom"} · ${CYCLES[cycle]?.label || "Monthly"}`;
export const planPrice = (key, cycle) => (PLANS[key] ? PLANS[key][cycle === "yearly" ? "yearly" : "monthly"] : 0);

// Which preset a saved plan name matches ("" = custom).
export function planKeyOf(name = "") {
  const n = String(name).toLowerCase();
  return PLAN_KEYS.find((k) => n.startsWith(PLANS[k].label.toLowerCase())) || "";
}

// What a shop is worth per month, whatever its cycle (yearly ÷ 12), for income totals.
export const monthlyValue = (amount, cycle) => Math.round((Number(amount) || 0) / (cycle === "yearly" ? 12 : 1));

export const PAYMENT_KINDS = { plan: "Plan", setup: "Setup fee", other: "Other" };
