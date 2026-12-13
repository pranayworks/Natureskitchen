import PageShell from "@/components/site/PageShell";
import NextSteps from "@/components/site/NextSteps";
import { PRODUCTS, STATUS } from "@/lib/products";
import { whatsappSalesLink } from "@/lib/site";

export const metadata = { title: "Roadmap & what's new · Paytoken", description: "What Paytoken does today, what we're building next, and every update we ship." };

// Only real, shipped updates go here, newest first.
const UPDATES = [
  { date: "14 Dec 2026", items: [
    "Shop hours: outside your hours, customers see \"Closed, opens at 6:00 am\"",
    "One-tap \"Sold out\" from the menu or the KOT screen",
    "Menu search, and \"good for right now\" suggestions by time of day",
    "Owner photos and star ratings in reviews",
  ] },
  { date: "13 Dec 2026", items: [
    "\"Ready in about 3 min\" wait timer for customers",
    "Daily sales summary on WhatsApp for owners",
    "Live demo shop you can try from this website",
    "Refer a shop",
  ] },
  { date: "Launch", items: [
    "Pay-first QR ordering with tokens, live KOT screen and slip printing",
    "Loud new-order alert, ready buzz, Telugu menu, tea customisation",
    "Sales report, Google review requests, WhatsApp menu sharing",
    "Scam protection and rush-hour stress tests",
  ] },
];

const NEXT_IDEAS = ["Combo deals (Tea + Samosa ₹25)", "Day-end cash tally", "Monthly report card on WhatsApp", "Free web page for your shop", "Happy-hour prices", "Staff theft alerts"];

export default function RoadmapPage() {
  const wa = whatsappSalesLink("Hi Paytoken! A feature I'd love for my shop: ");
  const group = (s) => PRODUCTS.filter((p) => p.status === s);
  return (
    <PageShell title="Roadmap & what's new" sub="What works today, what we're building next, and every update we ship. Shop owners shape this list.">
      <section className="mk-sec">
        <div className="wrap">
          <h2>The Paytoken family</h2>
          <p className="sub">One app that grows with your shop. Start with Order; add the rest as they arrive.</p>
          <div className="road">
            {["live", "next", "planned"].map((s) => (
              <div key={s} className="road-col">
                <h3><span className={`pill s-${s}`}>{STATUS[s]}</span></h3>
                {group(s).map((p) => (
                  <div key={p.key} id={p.key} className={`card road-card s-${s}`}>
                    <div style={{ fontSize: 30 }} aria-hidden="true">{p.icon}</div>
                    <strong>{p.name}</strong>
                    <span className="muted">{p.line}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mk-sec mk-alt">
        <div className="wrap">
          <h2>Smaller ideas we&apos;re exploring</h2>
          <p className="sub">Tell us which one you want first. The most-asked gets built first.</p>
          <div className="row">{NEXT_IDEAS.map((i) => <span key={i} className="chip" style={{ display: "inline-flex", alignItems: "center" }}>💡 {i}</span>)}</div>
          {wa && <div className="mk-cta"><a href={wa} target="_blank" rel="noreferrer" className="btn" style={{ background: "#25d366", color: "#08321a" }}>💬 Suggest a feature on WhatsApp</a></div>}
        </div>
      </section>

      <section className="mk-sec">
        <div className="wrap" style={{ maxWidth: 820 }}>
          <h2>What&apos;s new</h2>
          <p className="sub">Every update, newest first. Your shop gets them automatically, with nothing to install.</p>
          <ol className="timeline">
            {UPDATES.map((u) => (
              <li key={u.date}>
                <div className="tl-date">{u.date}</div>
                <ul>{u.items.map((i) => <li key={i}>{i}</li>)}</ul>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <NextSteps hide={["/roadmap"]} />
    </PageShell>
  );
}
