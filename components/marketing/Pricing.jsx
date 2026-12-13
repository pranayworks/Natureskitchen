// How pricing works: per-shop plans, agreed after a free demo.
const steps = [
  ["Free demo at your shop", "We show it working with your own menu. No payment, no signing anything."],
  ["A plan that fits your sales", "Small stall or busy canteen, we suggest a price based on your daily orders."],
  ["You see the full price first", "Everything is explained before you start. Nothing is added later without asking you."],
];

export default function Pricing() {
  return (
    <section className="mk-sec mk-alt" id="pricing">
      <div className="wrap">
        <h2>Simple, fair pricing</h2>
        <p className="sub">Every shop is different, so your plan is made for your shop. Use the khata calculator above to see what you're losing today.</p>
        <div className="mk-steps">
          {steps.map(([t, d]) => <div className="card" key={t}><h3 style={{ fontSize: 19 }}>{t}</h3><p className="muted" style={{ margin: 0 }}>{d}</p></div>)}
        </div>
        <div className="mk-cta"><a href="/#demo" className="btn btn-red">Get my price</a></div>
      </div>
    </section>
  );
}
