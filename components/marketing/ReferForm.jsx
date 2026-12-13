"use client";
import { useState } from "react";

// "Refer a shop": anyone can tell us about a shop owner who should see Paytoken.
export default function ReferForm() {
  const empty = { referrerName: "", referrerPhone: "", name: "", phone: "", shopName: "", area: "", website: "" };
  const [f, setF] = useState(empty);
  const [state, setState] = useState({ busy: false, done: false, error: "" });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const digits = (k) => (e) => setF({ ...f, [k]: e.target.value.replace(/\D/g, "").slice(0, 10) });

  const submit = async (e) => {
    e.preventDefault();
    setState({ busy: true, done: false, error: "" });
    const res = await fetch("/api/leads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, source: "referral", shopType: "Other" }) }).catch(() => null);
    const json = await res?.json().catch(() => ({}));
    if (res?.ok) { setState({ busy: false, done: true, error: "" }); setF(empty); }
    else setState({ busy: false, done: false, error: json?.error || "Could not send. Please try again." });
  };

  return (
    <section className="mk-sec" id="refer">
      <div className="wrap" style={{ maxWidth: 760 }}>
        <h2>Know a shop that loses money to khata?</h2>
        <p className="sub">Tell us about them. We'll call the owner, mention your name, and show them a free demo.</p>
        {state.done ? (
          <div className="card" role="status">
            <h3 style={{ fontSize: 22 }}>Thank you! 🙏</h3>
            <p style={{ margin: "6px 0 0" }}>We'll reach out to them soon.</p>
            <button type="button" className="btn-soft" style={{ marginTop: 12 }} onClick={() => setState({ busy: false, done: false, error: "" })}>Refer another shop</button>
          </div>
        ) : (
          <form onSubmit={submit} className="card mk-form">
            <label>Your name<input required minLength={2} maxLength={80} value={f.referrerName} onChange={set("referrerName")} autoComplete="name" /></label>
            <label>Your mobile<input required type="tel" inputMode="numeric" value={f.referrerPhone} onChange={digits("referrerPhone")} placeholder="9876543210" /></label>
            <label>Shop name<input required minLength={2} maxLength={100} value={f.shopName} onChange={set("shopName")} /></label>
            <label>Owner's name<input required minLength={2} maxLength={80} value={f.name} onChange={set("name")} /></label>
            <label>Owner's mobile<input required type="tel" inputMode="numeric" value={f.phone} onChange={digits("phone")} placeholder="9876543210" /></label>
            <label>Area / city<input maxLength={100} value={f.area} onChange={set("area")} placeholder="e.g. Kukatpally" /></label>
            <label className="hp" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={f.website} onChange={set("website")} /></label>
            <p className="muted full" style={{ margin: 0, fontSize: 13 }}>Please refer only people who'd be happy to hear from us.</p>
            {state.error && <p className="err full" role="alert" style={{ margin: 0 }}>{state.error}</p>}
            <button className="btn-red full" style={{ minHeight: 50, fontSize: 17 }} disabled={state.busy}>{state.busy ? "Sending…" : "Refer this shop"}</button>
          </form>
        )}
      </div>
    </section>
  );
}
