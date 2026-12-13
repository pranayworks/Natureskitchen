"use client";
import { useState } from "react";
import { IndianRupee, Pause, Play, KeyRound, Pencil, Landmark, ExternalLink, MessageCircle, RefreshCw, MapPin, Mail, Phone, ChevronDown, ChevronUp } from "lucide-react";
import { BUSINESS_TYPES, TYPE_KEYS, typeLabel } from "@/lib/businessTypes";
import { planState, indiaToday } from "@/lib/dates";
import { rupees } from "@/lib/format";
import { slugify } from "@/lib/slug";
import { Badge } from "./ui";
import { welcomeMessage, waTo } from "./welcome";

const fmtDate = (d) => (d ? new Date(`${d}T12:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—");
export const STATE = {
  paused: ["Paused", "gray"], overdue: ["Overdue", "red"], due: ["Renews soon", "amber"], active: ["Active", "green"], none: ["No plan date", "gray"],
};
export const clientState = (c) => (c.suspended ? "paused" : planState(c.paid_until));

// One client: plan, payments, links, pause/resume, edit and the shop's bank payout.
export default function ClientCard({ c, api, reload, cashfree, notify }) {
  const [panel, setPanel] = useState(""); // "" | pay | edit | bank | history
  const [busy, setBusy] = useState(false);
  const state = clientState(c);
  const base = (process.env.NEXT_PUBLIC_SITE_URL || (typeof window !== "undefined" ? window.location.origin : "")).replace(/\/+$/, "");
  const menuUrl = c.slug ? `${base}/${c.slug}` : `${base}/s/${c.id}`;
  const toggle = (p) => setPanel(panel === p ? "" : p);

  const act = async (body, ok) => {
    setBusy(true);
    const r = await api("POST", { shopId: c.id, ...body });
    setBusy(false);
    if (!r.ok) { notify({ tone: "error", text: r.error || "Something went wrong" }); return null; }
    if (ok) notify({ tone: "ok", text: ok(r) });
    reload();
    return r;
  };

  const sendLink = async () => {
    const r = await act({ action: "link" });
    if (!r) return;
    window.open(waTo(c.owner_phone, welcomeMessage({ shopName: c.name, email: c.owner_email, link: r.link, menuUrl })), "_blank", "noopener");
    notify({ tone: "ok", text: `New login link for ${c.name} opened in WhatsApp.` });
  };

  const [label, tone] = STATE[state];
  return (
    <div className="ad-row">
      <div className="ad-row-head">
        <div>
          <div className="ad-row-title">{c.name}</div>
          <div className="ad-row-sub">
            <span>{typeLabel(c.business_type)}</span>
            {c.area && <span><MapPin size={13} /> {c.area}</span>}
            {c.owner_email && <span><Mail size={13} /> {c.owner_email}</span>}
            {c.owner_phone && <span><Phone size={13} /> {c.owner_phone}</span>}
          </div>
        </div>
        <div className="ad-actions">
          <Badge tone={c.payment_mode === "test" ? "gray" : "blue"}>{c.payment_mode === "test" ? "Test payments" : "Live payments"}</Badge>
          <Badge tone={tone}>{label}</Badge>
        </div>
      </div>

      <dl className="ad-facts">
        <div><dt>Plan</dt><dd>{c.plan_name || "—"}{c.plan_amount ? ` · ${rupees(c.plan_amount)}` : ""}</dd></div>
        <div><dt>Paid until</dt><dd>{fmtDate(c.paid_until)}</dd></div>
        <div><dt>Received so far</dt><dd>{rupees(c.total_paid)}</dd></div>
        <div><dt>Customer money goes to</dt><dd>{c.cf_vendor_id ? `Shop's account ••${c.payout_last4} · ${c.cf_vendor_status || "pending"} · ${Number(c.split_percent)}%` : "Paytoken account"}</dd></div>
        <div><dt>Short link</dt><dd><a href={menuUrl} target="_blank" rel="noreferrer">{menuUrl.replace(/^https?:\/\//, "")}</a></dd></div>
      </dl>
      {c.admin_note && <p className="ad-muted" style={{ margin: 0, fontSize: 14 }}>{c.admin_note}</p>}

      <div className="ad-actions">
        <button className="ad-btn small success" onClick={() => toggle("pay")}><IndianRupee size={14} /> Record payment</button>
        {c.suspended
          ? <button className="ad-btn small" disabled={busy} onClick={() => act({ action: "resume" }, () => `${c.name} resumed.`)}><Play size={14} /> Resume</button>
          : <button className="ad-btn small" disabled={busy} onClick={() => confirm(`Pause ${c.name}? Customers won't be able to order by QR until you resume.`) && act({ action: "pause" }, () => `${c.name} paused.`)}><Pause size={14} /> Pause</button>}
        <button className="ad-btn small" disabled={busy || !c.owner_email} onClick={sendLink}><KeyRound size={14} /> Login link</button>
        <button className="ad-btn small" onClick={() => toggle("edit")}><Pencil size={14} /> Edit</button>
        <button className="ad-btn small" onClick={() => toggle("bank")}><Landmark size={14} /> Payout account</button>
        <a className="ad-btn small" href={menuUrl} target="_blank" rel="noreferrer"><ExternalLink size={14} /> Menu</a>
        {c.owner_phone && <a className="ad-btn small whatsapp" href={waTo(c.owner_phone, `Hi ${c.name}, this is Paytoken.`)} target="_blank" rel="noreferrer"><MessageCircle size={14} /> WhatsApp</a>}
        {c.payments.length > 0 && <button className="ad-btn small" onClick={() => toggle("history")}>{panel === "history" ? <ChevronUp size={14} /> : <ChevronDown size={14} />} Payments ({c.payments.length})</button>}
      </div>

      {panel === "pay" && <PaymentPanel c={c} act={act} busy={busy} close={() => setPanel("")} />}
      {panel === "edit" && <EditPanel c={c} act={act} busy={busy} close={() => setPanel("")} />}
      {panel === "bank" && <BankPanel c={c} act={act} busy={busy} cashfree={cashfree} />}
      {panel === "history" && (
        <div className="ad-sub-panel" style={{ padding: 0 }}>
          <table className="ad-table"><thead><tr><th>Date</th><th>Method</th><th>Note</th><th className="num">Amount</th></tr></thead>
            <tbody>{c.payments.map((p) => <tr key={p.id}><td>{fmtDate(p.paid_on)}</td><td>{p.method}</td><td className="ad-muted">{p.note || "—"}</td><td className="num">{rupees(p.amount)}</td></tr>)}</tbody></table>
        </div>
      )}
    </div>
  );
}

function PaymentPanel({ c, act, busy, close }) {
  const [f, setF] = useState({ amount: c.plan_amount ? String(c.plan_amount) : "", months: "1", method: "UPI", paidOn: indiaToday(), note: "" });
  const submit = async (e) => {
    e.preventDefault();
    const r = await act({ action: "payment", amount: Number(f.amount), months: Number(f.months), method: f.method, paidOn: f.paidOn, note: f.note },
      (res) => (res.paidUntil ? `Payment saved. ${c.name} is now paid until ${fmtDate(res.paidUntil)}.` : "Payment saved."));
    if (r) close();
  };
  return (
    <form onSubmit={submit} className="ad-form ad-sub-panel">
      <label>Amount received (₹)<input required inputMode="numeric" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value.replace(/\D/g, "") })} /></label>
      <label>Extend the plan by<select value={f.months} onChange={(e) => setF({ ...f, months: e.target.value })}>
        {[["0", "Don't change the date"], ["1", "1 month"], ["3", "3 months"], ["6", "6 months"], ["12", "12 months"]].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
      <label>Paid by<select value={f.method} onChange={(e) => setF({ ...f, method: e.target.value })}>{["UPI", "Cash", "Bank transfer", "Other"].map((m) => <option key={m}>{m}</option>)}</select></label>
      <label>Date<input type="date" value={f.paidOn} onChange={(e) => setF({ ...f, paidOn: e.target.value })} /></label>
      <label className="full">Note (optional)<input maxLength={200} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="e.g. UPI ref 4321" /></label>
      <div className="ad-form-actions"><button className="ad-btn primary" disabled={busy}>Save payment</button><button type="button" className="ad-btn" onClick={close}>Cancel</button></div>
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
    const r = await act({ action: "update", ...f, planAmount: Number(f.planAmount || 0) }, () => `${c.name} saved.`);
    if (r) close();
  };
  return (
    <form onSubmit={submit} className="ad-form ad-sub-panel">
      <label>Plan<input maxLength={60} value={f.planName} onChange={set("planName")} /></label>
      <label>Plan price (₹)<input inputMode="numeric" value={f.planAmount} onChange={(e) => setF({ ...f, planAmount: e.target.value.replace(/\D/g, "") })} /></label>
      <label>Paid until<input type="date" value={f.paidUntil} onChange={set("paidUntil")} /></label>
      <label>Owner&apos;s WhatsApp<input inputMode="numeric" value={f.ownerPhone} onChange={(e) => setF({ ...f, ownerPhone: e.target.value.replace(/\D/g, "").slice(0, 10) })} /></label>
      <label>Type of shop<select value={f.businessType} onChange={set("businessType")}>{TYPE_KEYS.map((k) => <option key={k} value={k}>{BUSINESS_TYPES[k].label}</option>)}</select></label>
      <label>Short link<input value={f.slug} onChange={(e) => setF({ ...f, slug: slugify(e.target.value) })} /></label>
      <label>Payments<select value={f.paymentMode} onChange={set("paymentMode")}><option value="test">Test mode (no real money)</option><option value="cashfree">Live (Cashfree)</option></select></label>
      <label>Shop&apos;s share of each payment (%)<input inputMode="decimal" value={f.splitPercent} onChange={set("splitPercent")} /></label>
      <label className="full">Private note<textarea rows={2} maxLength={500} value={f.note} onChange={set("note")} /></label>
      <div className="ad-form-actions"><button className="ad-btn primary" disabled={busy}>Save</button><button type="button" className="ad-btn" onClick={close}>Cancel</button></div>
    </form>
  );
}

function BankPanel({ c, act, busy, cashfree }) {
  const [f, setF] = useState({ kind: "bank", holder: "", accountNumber: "", ifsc: "", vpa: "", pan: "", email: c.owner_email, phone: c.owner_phone });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    const r = await act({ action: "payout", ...f }, (res) => `Sent to Cashfree. Status: ${res.status}. It usually turns ACTIVE within a day; use "Check status".`);
    if (r) setF({ ...f, accountNumber: "", vpa: "", pan: "" });
  };
  return (
    <div className="ad-sub-panel" style={{ display: "grid", gap: 12 }}>
      <p className="ad-muted" style={{ margin: 0, fontSize: 14 }}>
        Once Cashfree approves this account, each customer payment for this shop is split at checkout and the shop&apos;s share goes straight to its bank (Cashfree Easy Split).
        Until then it comes to your Paytoken account. Paytoken keeps only the last 4 digits.
      </p>
      {!cashfree && <div className="ad-notice tone-warn">Add your Cashfree keys in Vercel first.</div>}
      {c.cf_vendor_id && (
        <div className="ad-actions" style={{ alignItems: "center" }}><span>Current: ••{c.payout_last4} · <strong>{c.cf_vendor_status || "pending"}</strong></span>
          <button className="ad-btn small" disabled={busy} onClick={() => act({ action: "payoutStatus" }, (r) => `Cashfree says: ${r.status}`)}><RefreshCw size={14} /> Check status</button></div>
      )}
      <form onSubmit={submit} className="ad-form">
        <label>Pay to<select value={f.kind} onChange={set("kind")}><option value="bank">Bank account</option><option value="upi">UPI ID</option></select></label>
        <label>Account holder (as in bank)<input required value={f.holder} onChange={set("holder")} autoComplete="off" /></label>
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
        <div className="ad-form-actions"><button className="ad-btn primary" disabled={busy || !cashfree}><Landmark size={16} /> {c.cf_vendor_id ? "Update account" : "Add account"}</button></div>
      </form>
    </div>
  );
}
