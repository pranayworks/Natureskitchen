"use client";
import { CYCLES, planTitle, planPrice, planOf } from "@/lib/plans";
import { FEATURES, FEATURE_KEYS } from "@/lib/features";
import { rupees } from "@/lib/format";

// Pick a plan (from Plans & pricing) and how often the shop pays. Name, price and features fill in by themselves;
// the price can still be changed for this one shop. "Custom" lets you tick features by hand.
// value: { planKey, planName, planAmount, billingCycle, features }   onChange(next)   plans: list from /api/admin/plans
export default function PlanPicker({ value, onChange, plans = [] }) {
  const list = plans.filter((p) => p.active !== false);
  const plan = (value.planKey !== undefined ? list.find((p) => p.key === value.planKey) : null) ?? (value.planKey === "" ? null : planOf(value.planName, list));
  const cycle = value.billingCycle === "yearly" ? "yearly" : "monthly";
  const features = Array.isArray(value.features) ? value.features : FEATURE_KEYS;
  const pick = (key, c) => {
    const p = list.find((x) => x.key === key) || null;
    const price = planPrice(p, c);
    onChange({
      ...value, planKey: p ? p.key : "", billingCycle: c,
      planName: p ? planTitle(p, c) : value.planName,
      planAmount: price !== null ? String(price) : p ? "" : value.planAmount,
      features: p ? (p.unlocks || []) : features,
    });
  };
  const customised = !!plan && (plan.unlocks || []).join() !== features.join();
  const toggle = (k) => onChange({ ...value, features: features.includes(k) ? features.filter((x) => x !== k) : FEATURE_KEYS.filter((x) => x === k || features.includes(x)) });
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
      <div className="full ad-feature-box">
        <span className="ad-muted" style={{ fontSize: 13 }}>
          {plan ? `Features for this shop. Ticked = what ${plan.name} includes; tick or untick to give this shop more or less.` : "Custom plan: tick what this shop gets."}
          {plan && customised && <strong> Changed from the plan.</strong>}
        </span>
        <div className="ad-feature-list">
          <span className="on">✓ Core: QR menu, UPI &amp; cash orders, tokens, KOT screen, daily report</span>
          {FEATURE_KEYS.map((k) => (
            <label key={k} className="check"><input type="checkbox" checked={features.includes(k)} onChange={() => toggle(k)} /> {FEATURES[k].label}</label>
          ))}
          {plan && customised && <button type="button" className="ad-btn small" onClick={() => onChange({ ...value, features: plan.unlocks || [] })}>Reset to {plan.name}&apos;s features</button>}
        </div>
      </div>
    </>
  );
}
