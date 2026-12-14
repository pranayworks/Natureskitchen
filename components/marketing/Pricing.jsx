import { getPlans } from "@/lib/plansData";
import PlanCards from "./PlanCards";

// How pricing works, used when no plans are shown on the website.
const steps = [
  ["Free demo at your shop", "We show it working with your own menu. No payment, no signing anything."],
  ["A plan that fits your sales", "Small stall or busy canteen, we suggest a price based on your daily orders."],
  ["You see the full price first", "Everything is explained before you start. Nothing is added later without asking you."],
];

// Subscription plans, managed in the admin panel (Plans & pricing).
export default async function Pricing() {
  const { plans } = await getPlans({ website: true });
  return (
    <section className="mk-sec mk-alt" id="pricing">
      <div className="wrap">
        <h2>Simple monthly plans</h2>
        <p className="sub">Pay monthly, or yearly and save. No hidden charges. Every plan starts with a free demo at your shop.</p>
        {plans.length > 0 ? <PlanCards plans={plans} /> : (
          <>
            <div className="mk-steps">
              {steps.map(([t, d]) => <div className="card" key={t}><h3 style={{ fontSize: 19 }}>{t}</h3><p className="muted" style={{ margin: 0 }}>{d}</p></div>)}
            </div>
            <div className="mk-cta"><a href="/#demo" className="btn btn-red">Get my price</a></div>
          </>
        )}
      </div>
    </section>
  );
}
