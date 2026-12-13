import Link from "next/link";

// End-of-page links so every page leads somewhere useful.
export default function NextSteps({ hide = [] }) {
  const all = [
    ["/features", "🧩", "All features", "Everything Paytoken does for you and your customers."],
    ["/why-paytoken", "🏆", "Why Paytoken", "How we compare with QR stickers and billing software."],
    ["/pricing", "💰", "Pricing & khata calculator", "See how much khata costs you today."],
    ["/roadmap", "🗺️", "Roadmap", "What's live now and what we're building next."],
  ].filter(([href]) => !hide.includes(href));
  return (
    <section className="mk-sec mk-alt">
      <div className="wrap">
        <h2>Explore Paytoken</h2>
        <div className="mk-explore" style={{ marginTop: 16 }}>
          {all.map(([href, icon, t, d]) => (
            <Link key={href} href={href} className="card">
              <span aria-hidden="true" style={{ fontSize: 28 }}>{icon}</span>
              <strong>{t} →</strong>
              <span className="muted">{d}</span>
            </Link>
          ))}
        </div>
        <div className="mk-cta"><a href="/#demo" className="btn btn-red">Book a free demo</a><a href="/#live-demo" className="btn btn-soft">Try the live demo</a></div>
      </div>
    </section>
  );
}
