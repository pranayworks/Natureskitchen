// Who it's for, pricing approach, and common questions from shop owners.
const shops = ["Tea & coffee stalls", "Tiffin centres", "Juice & beverage shops", "Fast food & chaat", "Bakeries & sweets", "College & office canteens"];

const faqs = [
  ["Do my customers need to install an app?", "No. They scan the QR and the menu opens in their phone's browser."],
  ["What about customers without a smartphone?", "Take their order at the counter as you do today. Paytoken handles the QR customers, so the queue gets shorter for everyone."],
  ["Is it only in English?", "Customers can switch the menu between English and Telugu with one tap."],
  ["What do I need at the shop?", "Internet, and one phone or tablet at the counter for the KOT screen. A 58mm Bluetooth thermal printer is optional."],
  ["Can I change prices and items myself?", "Yes. Edit names and prices, mark items out of stock, or pause QR orders from your phone at any time."],
  ["What about cigarettes?", "Payment gateways don't allow tobacco, so they show on the menu as \"Buy at counter\"."],
  ["How is this different from a UPI QR sticker?", "A sticker takes money, but you still have to check every payment, people can show fake screenshots, and \"I'll pay tomorrow\" still happens. With Paytoken the order reaches you only after the payment is confirmed, and every order has a token."],
  ["How long will customers wait?", "Their phone shows a live wait time, like \"Ready in about 3 min\", based on how fast your shop is serving right now, and buzzes when it's ready."],
  ["How much does it cost?", "We keep it affordable for small shops. After a free demo at your shop, we'll suggest a plan that fits your daily orders."],
];

export default function Faq() {
  return (
    <section className="mk-sec" id="faq">
      <div className="wrap" style={{ display: "grid", gap: 36 }}>
        <div>
          <h2>Made for every street shop</h2>
          <div className="row" style={{ marginTop: 14 }}>
            {shops.map((s) => <span key={s} className="chip" style={{ display: "inline-flex", alignItems: "center" }}>{s}</span>)}
          </div>
        </div>
        <div>
          <h2>Questions shop owners ask</h2>
          <div className="mk-faq" style={{ marginTop: 14 }}>
            {faqs.map(([q, a]) => <details key={q}><summary>{q}</summary><p style={{ margin: "8px 0 0" }}>{a}</p></details>)}
          </div>
        </div>
      </div>
    </section>
  );
}
