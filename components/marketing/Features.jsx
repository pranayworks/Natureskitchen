// What Paytoken does: only features that exist in the app today.
const steps = [
  ["Scan", "Customer scans the QR at your shop. The menu opens in their browser, no app download."],
  ["Order & pay", "They pick items, choose \"less sugar\" or \"strong\", and pay by UPI."],
  ["Get a token", "Their phone shows a token number, orders ahead, and \"Ready in about 3 min\"."],
  ["Collect", "Your counter types the token. It matches a paid order, so you hand it over."],
];

const groups = [
  {
    title: "For your customers",
    sub: "A smooth experience that brings them back.",
    items: [
      ["📱", "Order from their own phone", "Scan, pick, pay. No app, no login, no waiting to place an order."],
      ["⏱️", "\"Ready in about 3 min\"", "A live wait time based on how fast your shop is serving right now. No more \"how long, anna?\""],
      ["🔔", "\"Your order is ready\"", "Tap Ready and their phone buzzes and chimes. No more shouting numbers."],
      ["🍵", "Tea the way they like it", "Less sugar, no sugar, strong, light or extra hot, printed on your slip."],
      ["🗣️", "English + తెలుగు", "The menu switches to Telugu with one tap."],
      ["⭐", "\"Order your usual\"", "Regulars reorder their favourite in one tap."],
      ["🍽️", "Order from the table", "Each table has its own QR. The order reaches your counter with the table number, and a \"Call waiter\" button asks for water, the bill or a waiter."],
      ["⏰", "Order for later", "Customers pay now and pick a time later today. You see it in \"For later today\" until 20 minutes before."],
    ],
  },
  {
    title: "For you, the owner",
    sub: "Less work at the counter, more money at day end.",
    items: [
      ["🎟️", "Pay-first tokens", "No order reaches your counter until the payment is confirmed. No khata."],
      ["🧾", "Live KOT screen + printing", "Paid orders appear instantly on any phone or tablet. Print slips on a 58mm printer."],
      ["🔊", "Loud new-order alert", "A chime that repeats until staff tap \"Seen\", and the screen never sleeps."],
      ["📲", "Daily WhatsApp summary", "Every night: today's money, orders, top item, busiest hour and vs yesterday. No need to open the app."],
      ["📊", "Sales report", "Money, cups per item, busiest hours, compared with yesterday and last week."],
      ["🍪", "Bigger bills", "\"Add a biscuit for ₹10?\" in every cart, plus \"Popular today\" badges."],
      ["👍", "Feedback + Google reviews", "Happy customers are sent to your Google page. Complaints come to you privately."],
      ["💬", "WhatsApp menu sharing", "Share your menu and order link with office and college groups."],
      ["✏️", "Change prices anytime", "Edit names and prices, mark items out of stock, or pause orders from your phone."],
      ["🛡️", "Scam protection", "Old, reused or made-up tokens are refused. A LIVE clock exposes screenshots. Prices can't be tampered with."],
      ["⚡", "Ready for rush hour", "Stress-tested with thousands of orders and 30 people paying in the same second."],
    ],
  },
];

export default function Features() {
  return (
    <>
      <section className="mk-sec" id="how">
        <div className="wrap">
          <h2>How it works</h2>
          <p className="sub">Set up in one visit. Your staff learn it in five minutes.</p>
          <div className="mk-steps">
            {steps.map(([t, d]) => <div className="card" key={t}><h3 style={{ fontSize: 19 }}>{t}</h3><p className="muted" style={{ margin: 0 }}>{d}</p></div>)}
          </div>
        </div>
      </section>
      <section className="mk-sec mk-alt" id="features">
        <div className="wrap" style={{ display: "grid", gap: 40 }}>
          {groups.map((g) => (
            <div key={g.title}>
              <h2>{g.title}</h2>
              <p className="sub">{g.sub}</p>
              <div className="mk-feat">
                {g.items.map(([icon, t, d]) => (
                  <div className="card" key={t}><div aria-hidden="true" style={{ fontSize: 28 }}>{icon}</div><h3>{t}</h3><p>{d}</p></div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
