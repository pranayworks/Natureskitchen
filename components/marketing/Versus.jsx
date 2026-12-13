// "Without Paytoken vs with Paytoken": the losses a shop has today and what changes.
const without = [
  ["📒", "Khata that never comes back. \"I'll pay tomorrow\" becomes never."],
  ["😵", "Rush-hour chaos: shouting, wrong orders, people leaving the queue."],
  ["💸", "Cash mistakes: wrong change, missing money at day end."],
  ["❓", "No idea what really sells, or which hour is busiest."],
  ["🚶", "Regulars go to the next stall when the counter is crowded."],
];
const withPt = [
  ["✅", "Customers pay before ordering. No payment, no token, no khata."],
  ["🎟️", "Every order has a token number, so the counter knows exactly who gets what."],
  ["📲", "Money comes by UPI. Less cash to count, no change problems."],
  ["📊", "A daily sales report: money, cups per item, busiest hours, vs yesterday and last week."],
  ["⭐", "Happy customers are asked to review you on Google, which brings new walk-ins."],
];

export default function Versus() {
  const col = (title, cls, rows) => (
    <div className={`card ${cls}`}>
      <h3 style={{ fontSize: 22, marginBottom: 12 }}>{title}</h3>
      <ul>{rows.map(([icon, text]) => <li key={text}><span aria-hidden="true">{icon}</span><span>{text}</span></li>)}</ul>
    </div>
  );
  return (
    <section className="mk-sec" id="why">
      <div className="wrap">
        <h2>Busy shops lose money in the same ways</h2>
        <p className="sub">Paytoken fixes the money leaks at the counter, so a busy day turns into a profitable day.</p>
        <div className="mk-vs">
          {col("Without Paytoken", "bad", without)}
          {col("With Paytoken", "good", withPt)}
        </div>
      </div>
    </section>
  );
}
