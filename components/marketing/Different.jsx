// "Why Paytoken is different": compared with what small shops use today.
// Kept generic and fair: no competitor is named.
const cols = ["Paytoken", "UPI QR sticker", "Billing software"];
const rows = [
  ["Customer pays before you make it", "yes", "no", "some"],
  ["Payment confirmed by the system, not by a screenshot", "yes", "no", "some"],
  ["Token number matched to each paid order", "yes", "no", "some"],
  ["Customers order themselves (no one needed to take orders)", "yes", "no", "some"],
  ["Live wait time on the customer's phone", "yes", "no", "some"],
  ["Menu in Telugu", "yes", "no", "some"],
  ["Daily sales summary on WhatsApp", "yes", "no", "some"],
  ["Works on the phone you already have", "yes", "yes", "some"],
  ["Made for ₹10–₹50 orders and the 5 pm rush", "yes", "yes", "some"],
];
const mark = { yes: ["✅", "Yes"], no: ["✖️", "No"], some: ["➖", "Sometimes, or as a paid add-on"] };

const reasons = [
  ["Built for street shops, not restaurants", "No tables, waiters or complicated billing. Just pay, token, collect."],
  ["Stops khata at the source", "Plain QR stickers take money but don't stop \"I'll pay tomorrow\" or fake screenshots. Pay-first tokens do."],
  ["Local and personal", "We're from Hyderabad. We set up your shop, train your staff and answer in Telugu."],
];

export default function Different() {
  return (
    <section className="mk-sec" id="different">
      <div className="wrap">
        <h2>Why Paytoken is different</h2>
        <p className="sub">Compared with what most small shops use today.</p>
        <div className="mk-feat" style={{ marginBottom: 24 }}>
          {reasons.map(([t, d], i) => (
            <div className="card" key={t} style={{ borderTop: "6px solid var(--red)" }}>
              <div style={{ fontWeight: 800, color: "var(--red)", fontSize: 22 }}>0{i + 1}</div>
              <h3>{t}</h3><p>{d}</p>
            </div>
          ))}
        </div>
        <div className="mk-table-wrap" role="region" aria-label="Comparison table" tabIndex={0}>
          <table className="mk-table">
            <thead>
              <tr><th scope="col"><span className="sr">Feature</span></th>{cols.map((c, i) => <th scope="col" key={c} className={i === 0 ? "us" : ""}>{c}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map(([label, ...vals]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  {vals.map((v, i) => <td key={i} className={i === 0 ? "us" : ""}><span aria-hidden="true">{mark[v][0]}</span><span className="sr">{mark[v][1]}</span></td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted" style={{ fontSize: 13, marginTop: 8 }}>➖ = sometimes, or as a paid add-on. Billing software differs by brand; ask your provider.</p>
      </div>
    </section>
  );
}
