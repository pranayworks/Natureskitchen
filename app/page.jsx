import Link from "next/link";

const steps = [
  ["Scan", "Customer scans the QR outside the shop. The menu opens in the browser, no app needed."],
  ["Pay", "They pay by UPI before the order is placed. No payment, no khata."],
  ["Token", "A token number appears on their phone as soon as the payment is confirmed."],
  ["Hand over", "Staff type the token on the KOT screen. If it matches a paid order, they hand it over."],
];

export default function Home() {
  return (
    <main>
      <section className="band">
        <div className="wrap" style={{ padding: "56px 16px" }}>
          <div style={{ fontWeight: 800, fontSize: 22, marginBottom: 20 }}>☕ Natures Kitchen Tea Stall</div>
          <h1 style={{ fontSize: "clamp(32px, 6vw, 52px)", maxWidth: 700 }}>Pay first. Collect with a token. No more khata.</h1>
          <p style={{ fontSize: 18, maxWidth: 560, opacity: 0.9 }}>
            QR ordering for tea, coffee and beverage shops. Customers order and pay on their phone, and the counter sees every paid order by token.
          </p>
          <Link href="/dashboard" className="btn btn-tur" style={{ marginTop: 16, fontSize: 17 }}>Open shop dashboard</Link>
        </div>
      </section>
      <section className="wrap grid" style={{ padding: "40px 16px" }}>
        {steps.map(([title, text], i) => (
          <div key={title} className="card">
            <h3 style={{ fontSize: 20 }}>{i + 1}. {title}</h3>
            <p className="muted">{text}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
