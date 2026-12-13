// Social proof built only from real data: live numbers (once meaningful),
// approved testimonials, and shops whose owners opted in. Empty parts are hidden.
const fmt = (n) => n.toLocaleString("en-IN");

export default function Proof({ stats, testimonials, shops }) {
  return (
    <section className="mk-sec mk-alt" id="proof">
      <div className="wrap" style={{ display: "grid", gap: 28 }}>
        {stats ? (
          <div className="mk-stats">
            <div><b>{fmt(stats.ordersServed)}</b><span>paid orders served</span></div>
            <div><b>{fmt(stats.liveShops)}</b><span>shops live this month</span></div>
            <div><b>{fmt(stats.ordersToday)}</b><span>orders today</span><span className="live" style={{ margin: "6px auto 0" }}><span className="live-dot" /><strong>LIVE</strong></span></div>
          </div>
        ) : (
          <div>
            <h2>Built carefully. Tested hard.</h2>
            <p className="sub">Before any shop goes live, we try to break it, so your counter never has to.</p>
            <div className="mk-stats">
              <div><b>28,000+</b><span>orders in our rush-hour stress test, with zero duplicate tokens</span></div>
              <div><b>30</b><span>customers paying in the same second, each got their own token</span></div>
              <div><b>20+</b><span>scam tricks tested and blocked: old, fake and reused tokens, price changes</span></div>
            </div>
          </div>
        )}

        {testimonials.length > 0 && (
          <div>
            <h2>What shop owners say</h2>
            <div className="mk-quotes" style={{ marginTop: 16 }}>
              {testimonials.map((t) => (
                <figure key={t.id} className="card">
                  <div className="stars" aria-label={`${t.rating || 5} out of 5 stars`}>{"★".repeat(t.rating || 5)}<span>{"★".repeat(5 - (t.rating || 5))}</span></div>
                  <blockquote>“{t.quote}”</blockquote>
                  <figcaption className="who">
                    {t.photo_url ? <img src={t.photo_url} alt={`${t.person_name}, ${t.shop_name}`} width={56} height={56} loading="lazy" />
                      : <span className="avatar" aria-hidden="true">{t.person_name[0]}</span>}
                    <span><strong>{t.person_name}</strong><br /><span className="muted">{t.shop_name}{t.area ? `, ${t.area}` : ""}</span></span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        )}

        {shops.length > 0 && (
          <div>
            <h3 style={{ fontSize: 22, marginBottom: 12 }}>Shops collecting with Paytoken</h3>
            <div className="mk-marquee"><div>{[...shops, ...shops].map((s, i) => <span key={`${s.id}-${i}`} aria-hidden={i >= shops.length}>🎟️ {s.name}</span>)}</div></div>
          </div>
        )}

        {testimonials.length === 0 && (
          <div className="card mk-first">
            <div style={{ fontSize: 34 }} aria-hidden="true">🌱</div>
            <div>
              <h3 style={{ fontSize: 21 }}>Be one of the first shops in your area</h3>
              <p className="muted" style={{ margin: "4px 0 0" }}>We're starting in Hyderabad and setting up every shop personally. Early shops get our full attention.</p>
            </div>
            <a href="/#demo" className="btn btn-red">Book a free demo</a>
          </div>
        )}
      </div>
    </section>
  );
}
