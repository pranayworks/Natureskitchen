"use client";
import { CYCLES, planTitle, planPrice, planOf } from "@/lib/plans";
import { rupees } from "@/lib/format";

// Pick a plan (from Plans & pricing) and how often the shop pays. Name and price fill in by themselves;
// the price can still be changed for this one shop.
// value: { planName, planAmount, billingCycle }   onChange(next)   plans: list from /api/admin/plans
export default function PlanPicker({ value, onChange, plans = [] }) {
  const list = plans.filter((p) => p.active !== false);
  const plan = planOf(value.planName, list);
  const cycle = value.billingCycle === "yearly" ? "yearly" : "monthly";
  const pick = (key, c) => {
    const p = list.find((x) => x.key === key) || null;
    const price = planPrice(p, c);
    onChange({ ...value, billingCycle: c, planName: p ? planTitle(p, c) : value.planName, planAmount: price !== null ? String(price) : p ? "" : value.planAmount });
  };
  return (
    <>
      <label>Plan
        <select value={plan?.key || ""} onChange={(e) => pick(e.target.value, cycle)}>
          {list.map((p) => {
            const m = planPrice(p, "monthly");
            return <option key={p.key} value={p.key}>{p.name}{m !== null ? ` · ${rupees(m)}/mo` : " · no price yet"}</option>;
          })}
          <option value="">Custom</option>
        </select>
      </label>
      <label>Pays
        <select value={cycle} onChange={(e) => pick(plan?.key || "", e.target.value)}>
          {Object.entries(CYCLES).map(([k, c]) => <option key={k} value={k}>{c.label}</option>)}
        </select>
      </label>
      {!plan && <label>Plan name<input maxLength={60} value={value.planName} onChange={(e) => onChange({ ...value, planName: e.target.value })} placeholder="e.g. Special offer" /></label>}
      <label>Price per {CYCLES[cycle].per} (₹)
        <input inputMode="numeric" value={value.planAmount} onChange={(e) => onChange({ ...value, planAmount: e.target.value.replace(/\D/g, "") })} placeholder={plan ? "Set in Plans & pricing, or type here" : ""} />
      </label>
    </>
  );
}
