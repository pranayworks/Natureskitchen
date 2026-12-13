import PageShell from "@/components/site/PageShell";
import NextSteps from "@/components/site/NextSteps";
import { COMPANY } from "@/lib/site";

export const metadata = { title: "About · Paytoken", description: "Why we built Paytoken: a tea stall in Hyderabad that kept losing money to khata." };

const values = [
  ["🤝", "Honest, always", "Clear prices, no hidden charges, no fake reviews. If something doesn't work for your shop, we'll tell you."],
  ["🏪", "Made for small shops", "Not a big restaurant system squeezed down. Every screen is built for a busy counter and a ₹10 tea."],
  ["🗣️", "Your language, your city", "We're in Hyderabad. We visit, we set up, we answer in Telugu or English."],
  ["🔒", "Your data is yours", "Your sales are visible only to you. We never sell your data or your customers' data."],
];

export default function AboutPage() {
  return (
    <PageShell title="About Paytoken" sub={`A small team in ${COMPANY.city.split(",")[0]}, building for the shops on our own street.`}>
      <section className="mk-sec">
        <div className="wrap about">
          <div>
            <h2>It started with khata</h2>
            <p>Paytoken began at a tea stall in Hyderabad. Every day, regulars said &quot;I&apos;ll pay tomorrow&quot;, and many tomorrows never came. In the evening rush, orders got mixed up, people left the queue, and at night the money never quite matched.</p>
            <p>Big restaurant software was too costly and complicated for a tea counter. A plain UPI sticker took money, but couldn&apos;t stop khata, fake payment screenshots or the chaos.</p>
            <p>So we built something simple: <strong>no payment, no token</strong>. Customers order and pay on their own phone, get a token, and the counter makes only paid orders. It worked, and now we&apos;re bringing it to every street shop.</p>
          </div>
          <div className="card about-quote">
            <div style={{ fontSize: 44 }} aria-hidden="true">🎟️</div>
            <p style={{ fontSize: 22, fontWeight: 800, margin: "8px 0" }}>Our mission: no small shop should lose money it has already earned.</p>
            <p className="muted" style={{ margin: 0 }}>Every feature we build has to make a shop owner more money, save them money, or save them time.</p>
          </div>
        </div>
      </section>
      <section className="mk-sec mk-alt">
        <div className="wrap">
          <h2>What we stand for</h2>
          <div className="mk-feat" style={{ marginTop: 16 }}>
            {values.map(([i, t, d]) => <div className="card" key={t}><div aria-hidden="true" style={{ fontSize: 28 }}>{i}</div><h3>{t}</h3><p>{d}</p></div>)}
          </div>
        </div>
      </section>
      <NextSteps />
    </PageShell>
  );
}
