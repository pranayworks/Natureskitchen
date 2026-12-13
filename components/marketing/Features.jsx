// What Paytoken does: only features that exist in the app today.
const steps = [
  ["Scan", "Customer scans the QR at your shop. The menu opens in their browser, no app download."],
  ["Order & pay", "They pick items, choose \"less sugar\" or \"strong\", and pay by UPI."],
  ["Get a token", "Their phone shows a token number and how many orders are ahead."],
  ["Collect", "Your counter types the token. It matches a paid order, so you hand it over."],
];

const features = [
  ["🎟️", "Pay-first tokens", "No order reaches your counter until it is paid."],
  ["🧾", "KOT screen + printing", "Paid orders appear live on a phone or tablet. Print slips on a 58mm thermal printer."],
  ["🔔", "\"Your order is ready\"", "Tap Ready and the customer's phone buzzes. No more shouting numbers."],
  ["🍵", "Tea the way they like it", "Less sugar, no sugar, strong, light or extra hot, printed on the ticket."],
  ["🗣️", "English + తెలుగు", "Customers switch the menu to Telugu with one tap."],
  ["⭐", "\"Order your usual\"", "Regulars reorder their usual in one tap."],
  ["✨", "Bigger bills", "\"Add a biscuit for ₹10?\" suggested in every cart, plus \"Popular today\" badges."],
  ["📊", "Daily sales report", "Money, orders, cups per item, busiest hours, compared with yesterday and last week."],
  ["👍", "Feedback + Google reviews", "Happy customers are asked to rate you on Google. Complaints come to you privately."],
  ["💬", "WhatsApp menu sharing", "Share your menu and order link with office and college groups."],
  ["🛡️", "Scam protection", "Old or made-up tokens are refused, screenshots are easy to spot, and prices can't be changed by customers."],
  ["⚡", "Ready for rush hour", "Built and load-tested for crowds ordering at the same moment."],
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
        <div className="wrap">
          <h2>Everything a busy counter needs</h2>
          <p className="sub">Made for small Indian food shops: simple, UPI-first, and in your language.</p>
          <div className="mk-feat">
            {features.map(([icon, t, d]) => (
              <div className="card" key={t}><div aria-hidden="true" style={{ fontSize: 28 }}>{icon}</div><h3>{t}</h3><p>{d}</p></div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
