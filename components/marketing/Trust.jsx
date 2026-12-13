// Why owners can trust Paytoken: only promises the product already keeps.
const points = [
  ["🔒", "You set the prices", "Prices come only from your menu. Customers can't change what they pay, even with tricks."],
  ["🎟️", "Only paid orders reach you", "The KOT screen shows an order only after the payment is confirmed by the payment company."],
  ["🚫", "Fake tokens don't work", "Old, reused or made-up token numbers are refused. A LIVE moving clock makes screenshots easy to spot."],
  ["📱", "No app, any phone", "Customers just scan. Your counter needs one phone or tablet with internet."],
  ["🤝", "We set it up with you", "We come to your shop, add your menu, print your QR and train your staff."],
  ["🗣️", "Help in Telugu or English", "Call or WhatsApp a real person who knows your shop."],
];

export default function Trust() {
  return (
    <section className="mk-sec" id="trust">
      <div className="wrap">
        <h2>Your money. Your shop. Safe.</h2>
        <p className="sub">Built for owners who've lost money before and don't want to lose it again.</p>
        <div className="mk-feat">
          {points.map(([i, t, d]) => <div className="card" key={t}><div aria-hidden="true" style={{ fontSize: 28 }}>{i}</div><h3>{t}</h3><p>{d}</p></div>)}
        </div>
      </div>
    </section>
  );
}
