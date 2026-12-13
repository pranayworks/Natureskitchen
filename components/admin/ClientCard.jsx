"use client";
import { useState } from "react";
import { BUSINESS_TYPES, TYPE_KEYS, typeLabel } from "@/lib/businessTypes";
import { planState, indiaToday } from "@/lib/dates";
import { rupees } from "@/lib/format";
import { slugify } from "@/lib/slug";
import { welcomeMessage, waTo } from "./welcome";

const fmtDate = (d) => (d ? new Date(`${d}T12:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—");
const BADGE = {
  paused: ["⏸️ Paused", "var(--mute)"], overdue: ["⚠️ Overdue", "var(--red)"], due: ["🔔 Renews soon", "#b37f00"], active: ["✅ Active", "var(--ok)"], none: ["No plan date", "var(--mute)"],
};
export const clientState = (c) => (c.suspended ? "paused" : planState(c.paid_until));

// One client: plan, payments, links, pause/resume, edit and the shop's bank payout.
export default function ClientCard({ c, api, reload, cashfree }) {
  const [panel, setPanel] = useState(""); // "" | pay | edit | bank
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const state = clientState(c);
  const base = (process.env.NEXT_PUBLIC_SITE_URL || (typeof window !== "undefined" ? window.location.origin : "")).replace(/\/+$/, "");
  const menuUrl = c.slug ? `${base}/${c.slug}` : `${base}/s/${c.id}`;

  const act = async (body, ok) => {
    setBusy(true); setMsg("");
    const r = await api("POST", { shopId: c.id, ...body });
    setBusy(false);
    if (!r.ok) { setMsg(r.error || "Something went wrong"); return null; }
    if (ok) setMsg(ok(r));
    reload();
    return r;
  };

  const sendLink = async () => {
    const r = await act({ action: "link" });
    if (!r) return;
    const text = welcomeMessage({ shopName: c.name, email: c.owner_email, link: r.link, menuUrl });
    window.open(waTo(c.owner_phone, text), "_blank", "noopener");
    setMsg("New login link made and opened in WhatsApp.");
  };

  const [badge, color] = BADGE[state];
  return (
    <div className="card client" style={{ borderLeft: `6px solid ${color}` }}>
      <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <div style={{ fontWeight: 800, fontSize: 19 }}>{BUSINESS_TYPES[c.business_type]?.icon} {c.name}</div>
          <div className="muted" style={{ fontSize: 14 }}>{typeLabel(c.business_type)}{c.area ? ` · ${c.area}` : ""}</div>
        </div>
        <span style={{ fontWeight: 800, color, fontSize: 14 }}>{badge}</span>
      </div>

      <dl className="client-facts">
        <div><dt>Plan</dt><dd>{c.plan_name || "—"} {c.plan_amount ? `· ${rupees(c.plan_amount)}` : ""}</dd></div>
        <div><dt>Paid until</dt><dd>{fmtDate(c.paid_until)}</dd></div>
        <div><dt>Received so far</dt><dd>{rupees(c.total_paid)}</dd></div>
        <div><dt>Owner</dt><dd>{c.owner_email || "—"}{c.owner_phone ? ` · ${c.owner_phone}` : ""}</dd></div>
        <div><dt>Payments</dt><dd>{c.payment_mode === "test" ? "Test mode" : "Live (Cashfree)"}</dd></div>
        <div><dt>Money goes to</dt><dd>{c.cf_vendor_id ? `Shop's own account ••${c.payout_last4} (${c.cf_vendor_status || "pending"}) · ${Number(c.split_percent)}% to shop` : "Paytoken's account (no bank added)"}</dd></div>
        <div className="full"><dt>Short link</dt><dd><a href={menuUrl} target="_blank" rel="noreferrer">{menuUrl.replace(/^https?:\/\//, "")}</a></dd></div>
        {c.admin_note && <div className="full"><dt>Note</dt><dd>{c.admin_note}</dd></div>}
      </dl>

      <div className="row" style={{ gap: 8 }}>
        <button className="btn-ok" onClick={() => setPanel(panel === "pay" ? "" : "pay")}>💰 Record payment</button>
        {c.suspended
          ? <button className="btn-soft" disabled={busy} onClick={() => act({ action: "resume" }, () => "Resumed. Customers can order again.")}>▶️ Resume</button>
          : <button className="btn-soft" disabled={busy} onClick={() => confirm(`Pause ${c.name}? Customers won't be able to order by QR until you resume.`) && act({ action: "pause" }, () => "Paused.")}>⏸️ Pause</button>}
        <button className="btn-soft" disabled={busy || !c.owner_email} onClick={sendLink}>🔑 New login link</button>
        <button className="btn-soft" onClick={() => setPanel(panel === "edit" ? "" : "edit")}>✏️ Edit</button>
        <button className="btn-soft" onClick={() => setPanel(panel === "bank" ? "" : "bank")}>🏦 Shop&apos;s bank</button>
        <a className="btn btn-soft" href={menuUrl} target="_blank" rel="noreferrer">Open menu</a>
        {c.owner_phone && <a className="btn" style={{ background: "#25d366", color: "#08321a" }} href={waTo(c.owner_phone, `Hi ${c.name}, this is Paytoken.`)} target="_blank" rel="noreferrer">WhatsApp</a>}
      </div>
      {msg && <p role="status" className={/could|invalid|enter|not |taken|fail|must/i.test(msg) ? "err" : "okmsg"} style={{ margin: 0 }}>{msg}</p>}

      {panel === "pay" && <PaymentPanel c={c} act={act} busy={busy} close={() => setPanel("")} />}
      {panel === "edit" && <EditPanel c={c} act={act} busy={busy} close={() => setPanel("")} />}
      {panel === "bank" && <BankPanel c={c} act={act} busy={busy} cashfree={cashfree} />}

      {c.payments.length > 0 && (
        <details>
          <summary className="muted" style={{ cursor: "pointer" }}>Payment history ({c.payments.length})</summary>
          <ul style={{ margin: "8px 0 0", paddingLeft: 18 }}>
            {c.payments.map((p) => <li key={p.id}>{fmtDate(p.paid_on)} · {rupees(p.amount)} · {p.method}{p.note ? ` · ${p.note}` : ""}</li>)}
          </ul>
        </details>
      )}
    </div>
  );
}

function PaymentPanel({ c, act, busy, close }) {
  const [f, setF] = useState({ amount: c.plan_amount ? String(c.plan_amount) : "", months: "1", method: "UPI", paidOn: indiaToday(), note: "" });
  const submit = async (e) => {
    e.preventDefault();
    const r = await act({ action: "payment", amount: Number(f.amount), months: Number(f.months), method: f.method, paidOn: f.paidOn, note: f.note },
      (res) => (res.paidUntil ? `Saved. Plan now paid until ${fmtDate(res.paidUntil)}.` : "Payment saved."));
    if (r) close();
  };
  return (
    <form onSubmit={submit} className="mk-form client-panel">
      <label>Amount received (₹)<input required inputMode="numeric" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value.replace(/\D/g, "") })} /></label>
      <label>Extends the plan by<select value={f.months} onChange={(e) => setF({ ...f, months: e.target.value })}>
        {[["0", "Don't change the date"], ["1", "1 month"], ["3", "3 months"], ["6", "6 months"], ["12", "12 months"]].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
      <label>Paid by<select value={f.method} onChange={(e) => setF({ ...f, method: e.target.value })}>{["UPI", "Cash", "Bank transfer", "Other"].map((m) => <option key={m}>{m}</option>)}</select></label>
      <label>Date<input type="date" value={f.paidOn} onChange={(e) => setF({ ...f, paidOn: e.target.value })} /></label>
      <label className="full">Note (optional)<input maxLength={200} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="e.g. UPI ref 4321" /></label>
      <div className="row full"><button className="btn-ok" disabled={busy}>Save payment</button><button type="button" className="btn-soft" onClick={close}>Cancel</button></div>
    </form>
  );
}

function EditPanel({ c, act, busy, close }) {
  const [f, setF] = useState({
    planName: c.plan_name, planAmount: String(c.plan_amount || ""), paidUntil: c.paid_until || "", ownerPhone: c.owner_phone, note: c.admin_note,
    businessType: c.business_type, slug: c.slug || "", paymentMode: c.payment_mode === "cashfree" ? "cashfree" : "test", splitPercent: String(Number(c.split_percent)),
  });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    if (f.paymentMode === "cashfree" && c.payment_mode !== "cashfree" && !confirm("Switch this shop to LIVE payments? Customers will pay real money.")) return;
    const r = await act({ action: "update", ...f, planAmount: Number(f.planAmount || 0) }, () => "Saved.");
    if (r) close();
  };
  return (
    <form onSubmit={submit} className="mk-form client-panel">
      <label>Plan<input maxLength={60} value={f.planName} onChange={set("planName")} /></label>
      <label>Plan price (₹)<input inputMode="numeric" value={f.planAmount} onChange={(e) => setF({ ...f, planAmount: e.target.value.replace(/\D/g, "") })} /></label>
      <label>Paid until<input type="date" value={f.paidUntil} onChange={set("paidUntil")} /></label>
      <label>Owner&apos;s WhatsApp<input inputMode="numeric" value={f.ownerPhone} onChange={(e) => setF({ ...f, ownerPhone: e.target.value.replace(/\D/g, "").slice(0, 10) })} /></label>
      <label>Type of shop<select value={f.businessType} onChange={set("businessType")}>{TYPE_KEYS.map((k) => <option key={k} value={k}>{BUSINESS_TYPES[k].label}</option>)}</select></label>
      <label>Short link<input value={f.slug} onChange={(e) => setF({ ...f, slug: slugify(e.target.value) })} /></label>
      <label>Payments<select value={f.paymentMode} onChange={set("paymentMode")}><option value="test">Test mode (no real money)</option><option value="cashfree">Live (Cashfree)</option></select></label>
      <label>Shop&apos;s share of each payment (%)<input inputMode="decimal" value={f.splitPercent} onChange={set("splitPercent")} /></label>
      <label className="full">Note<textarea rows={2} maxLength={500} value={f.note} onChange={set("note")} /></label>
      <div className="row full"><button className="btn-red" disabled={busy}>Save</button><button type="button" className="btn-soft" onClick={close}>Cancel</button></div>
    </form>
  );
}

function BankPanel({ c, act, busy, cashfree }) {
  const [f, setF] = useState({ kind: "bank", holder: "", accountNumber: "", ifsc: "", vpa: "", pan: "", email: c.owner_email, phone: c.owner_phone });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    const r = await act({ action: "payout", ...f }, (res) => `Sent to Cashfree. Status: ${res.status}. It usually becomes ACTIVE within a day; tap "Check status".`);
    if (r) setF({ ...f, accountNumber: "", vpa: "", pan: "" });
  };
  return (
    <div className="client-panel" style={{ display: "grid", gap: 10 }}>
      <p className="muted" style={{ margin: 0, fontSize: 14 }}>
        Customer payments for this shop go straight to the shop&apos;s own bank once Cashfree approves the account (Cashfree &quot;Easy Split&quot;).
        Until then, the money comes to your Paytoken Cashfree account. Paytoken keeps only the last 4 digits.
      </p>
      {!cashfree && <p className="err" style={{ margin: 0 }}>Add the Cashfree keys in Vercel first.</p>}
      {c.cf_vendor_id && (
        <div className="row"><span>Current: ••{c.payout_last4} · <strong>{c.cf_vendor_status || "pending"}</strong></span>
          <button className="btn-soft" disabled={busy} onClick={() => act({ action: "payoutStatus" }, (r) => `Cashfree says: ${r.status}`)}>🔄 Check status</button></div>
      )}
      <form onSubmit={submit} className="mk-form">
        <label>Pay to<select value={f.kind} onChange={set("kind")}><option value="bank">Bank account</option><option value="upi">UPI ID</option></select></label>
        <label>Account holder name (as in bank)<input required value={f.holder} onChange={set("holder")} autoComplete="off" /></label>
        {f.kind === "bank" ? (
          <>
            <label>Account number<input required inputMode="numeric" value={f.accountNumber} onChange={(e) => setF({ ...f, accountNumber: e.target.value.replace(/\D/g, "") })} autoComplete="off" /></label>
            <label>IFSC<input required value={f.ifsc} onChange={(e) => setF({ ...f, ifsc: e.target.value.toUpperCase() })} placeholder="SBIN0001234" autoComplete="off" /></label>
          </>
        ) : (
          <label>UPI ID<input required value={f.vpa} onChange={set("vpa")} placeholder="ravi@okaxis" autoComplete="off" /></label>
        )}
        <label>Owner&apos;s PAN<input required value={f.pan} onChange={(e) => setF({ ...f, pan: e.target.value.toUpperCase() })} placeholder="ABCDE1234F" autoComplete="off" /></label>
        <label>Owner&apos;s email<input type="email" required value={f.email} onChange={set("email")} /></label>
        <label>Owner&apos;s phone<input required inputMode="numeric" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value.replace(/\D/g, "").slice(0, 10) })} /></label>
        <div className="full"><button className="btn-red" disabled={busy || !cashfree}>{c.cf_vendor_id ? "Update bank account" : "Add bank account"}</button></div>
      </form>
    </div>
  );
}
