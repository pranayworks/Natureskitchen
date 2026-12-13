"use client";
import { useState } from "react";
import { whatsappSalesLink } from "@/lib/site";

const TYPES = ["Tea / coffee stall", "Tiffin centre", "Juice / beverages", "Fast food", "Bakery / sweets", "Restaurant", "Other"];

// "Book a free demo": saves the lead and offers WhatsApp for a faster reply.
export default function DemoForm() {
  const [f, setF] = useState({ name: "", phone: "", shopName: "", shopType: TYPES[0], area: "", message: "", preferredAt: "", website: "" });
  const [state, setState] = useState({ busy: false, done: false, error: "" });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const wa = whatsappSalesLink(`Hi Paytoken! I'd like a demo for my shop${f.shopName ? ` "${f.shopName}"` : ""}${f.area ? ` in ${f.area}` : ""}.`);

  const submit = async (e) => {
    e.preventDefault();
    setState({ busy: true, done: false, error: "" });
    const res = await fetch("/api/leads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) }).catch(() => null);
    const json = await res?.json().catch(() => ({}));
    if (res?.ok) setState({ busy: false, done: true, error: "" });
    else setState({ busy: false, done: false, error: json?.error || "Could not send. Please try again." });
  };

  return (
    <section className="mk-sec mk-alt" id="demo">
      <div className="wrap" style={{ maxWidth: 760 }}>
        <h2>Book a free demo</h2>
        <p className="sub">We'll visit your shop, set up your menu and QR, and show your staff how it works. No obligation.</p>
        {state.done ? (
          <div className="card" role="status">
            <h3 style={{ fontSize: 22 }}>Thank you! 🙏</h3>
            <p style={{ marginBottom: 0 }}>We've got your request and will call you soon on {f.phone}.</p>
            {wa && <a href={wa} target="_blank" rel="noreferrer" className="btn" style={{ marginTop: 12, background: "#25d366", color: "#08321a" }}>Message us on WhatsApp</a>}
          </div>
        ) : (
          <form onSubmit={submit} className="card mk-form">
            <label>Your name<input required minLength={2} maxLength={80} value={f.name} onChange={set("name")} autoComplete="name" /></label>
            <label>Mobile number<input required type="tel" inputMode="numeric" maxLength={10} value={f.phone}
              onChange={(e) => setF({ ...f, phone: e.target.value.replace(/\D/g, "").slice(0, 10) })} placeholder="9876543210" autoComplete="tel-national" /></label>
            <label>Shop name<input required minLength={2} maxLength={100} value={f.shopName} onChange={set("shopName")} /></label>
            <label>Type of shop<select value={f.shopType} onChange={set("shopType")}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
            <label>Area / city<input maxLength={100} value={f.area} onChange={set("area")} placeholder="e.g. Gachibowli, Hyderabad" /></label>
            <label>Preferred day &amp; time (optional)<input type="datetime-local" value={f.preferredAt} onChange={set("preferredAt")} /></label>
            <label className="full">Anything you'd like us to know? (optional)
              <textarea rows={3} maxLength={500} value={f.message} onChange={set("message")} placeholder="e.g. about 200 teas a day, rush at 5 pm" /></label>
            <label className="hp" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={f.website} onChange={set("website")} /></label>
            {state.error && <p className="err full" role="alert" style={{ margin: 0 }}>{state.error}</p>}
            <div className="row full">
              <button className="btn-red" style={{ minHeight: 50, fontSize: 17, flex: "1 1 200px" }} disabled={state.busy}>{state.busy ? "Sending…" : "Book my free demo"}</button>
              {wa && <a href={wa} target="_blank" rel="noreferrer" className="btn" style={{ minHeight: 50, background: "#25d366", color: "#08321a", flex: "1 1 200px" }}>Or WhatsApp us</a>}
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
