"use client";
import { PLANS, PLAN_KEYS, CYCLES, planTitle, planPrice, planKeyOf } from "@/lib/plans";
import { rupees } from "@/lib/format";

// Pick a plan and how often the shop pays; the name and price fill in by themselves (price can still be changed).
// value: { planName, planAmount, billingCycle }   onChange(next)
export default function PlanPicker({ value, onChange }) {
  const key = planKeyOf(value.planName);
  const cycle = value.billingCycle === "yearly" ? "yearly" : "monthly";
  const pick = (k, c) => onChange({ ...value, billingCycle: c, planName: k ? planTitle(k, c) : value.planName, planAmount: k ? String(planPrice(k, c)) : value.planAmount });
  return (
    <>
      <label>Plan
        <select value={key} onChange={(e) => pick(e.target.value, cycle)}>
          {PLAN_KEYS.map((k) => <option key={k} value={k}>{PLANS[k].label} · {rupees(PLANS[k].monthly)}/mo</option>)}
          <option value="">Custom</option>
        </select>
      </label>
      <label>Pays
        <select value={cycle} onChange={(e) => pick(key, e.target.value)}>
          {Object.entries(CYCLES).map(([k, c]) => <option key={k} value={k}>{c.label}</option>)}
        </select>
      </label>
      {!key && <label>Plan name<input maxLength={60} value={value.planName} onChange={(e) => onChange({ ...value, planName: e.target.value })} placeholder="e.g. Special offer" /></label>}
      <label>Price per {cycle === "yearly" ? "year" : "month"} (₹)
        <input inputMode="numeric" value={value.planAmount} onChange={(e) => onChange({ ...value, planAmount: e.target.value.replace(/\D/g, "") })} />
      </label>
    </>
  );
}
