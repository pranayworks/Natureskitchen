import Link from "next/link";
import { DEMO_SHOP_ID } from "@/lib/site";

// Top of the sales site: the promise, two buttons, and a phone showing a token.
export default function Hero() {
  return (
    <section className="mk-hero">
      <div className="wrap">
        <div>
          <h1>No payment, no token.<br />No more khata.</h1>
          <p className="lead">
            Customers scan your QR, order on their own phone and pay by UPI. They get a token number, and your counter sees only
            paid orders. Built for tea stalls, tiffin centres and every busy street shop.
          </p>
          <p className="te" style={{ opacity: 0.9, margin: "8px 0 0" }}>ముందు పేమెంట్, తర్వాత టోకెన్. ఖాతా లేదు, గొడవ లేదు.</p>
          <div className="mk-cta">
            <a href="/#demo" className="btn btn-tur">Book a free demo</a>
            <Link href={`/s/${DEMO_SHOP_ID}`} className="btn btn-ghost">Try the live demo →</Link>
          </div>
        </div>
        <div className="mk-phone" aria-label="Example: a customer's phone showing token 12">
          <div style={{ fontSize: 13, color: "#7a5a4e" }}>Your Tea Stall</div>
          <div style={{ fontWeight: 600, marginTop: 6 }}>Your token number</div>
          <div className="tok">12</div>
          <div style={{ fontSize: 14 }}>Show this at the counter</div>
          <div className="steps" style={{ marginTop: 14 }}>
            <div className="on">Paid</div><div className="on">Preparing</div><div>Ready</div><div>Collected</div>
          </div>
          <div className="eta" style={{ fontSize: 17, marginTop: 8 }}>⏱️ Ready in about 3 min</div>
          <div style={{ fontWeight: 700, margin: "8px 0" }}>2 orders ahead of you</div>
          <div className="live" style={{ marginTop: 0 }}><span className="live-dot" /><strong>LIVE</strong><span>2 × Ginger tea · ₹30 paid</span></div>
        </div>
      </div>
    </section>
  );
}
