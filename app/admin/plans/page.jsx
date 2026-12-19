"use client";
import { useCallback, useEffect, useState } from "react";
import { Tags, Plus, Save, ArrowUp, ArrowDown, Archive, RotateCcw, ExternalLink, Eye, EyeOff, Star, X } from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import { Panel, Empty, Notice, Toast, Badge } from "@/components/admin/ui";
import { useAdminApi } from "@/components/admin/useAdminApi";
import { useOwner } from "@/components/owner/useOwner";
import { rupees } from "@/lib/format";
import { planOf, yearlySaving } from "@/lib/plans";
import { FEATURES, FEATURE_KEYS, CORE_FEATURES } from "@/lib/features";

const blank = { name: "", tagline: "", monthly_price: "", yearly_price: "", setup_fee: "", features: "", badge: "", highlight: false, show_on_website: true, unlocks: [] };
const toForm = (p) => ({ ...blank, ...p, monthly_price: p.monthly_price ?? "", yearly_price: p.yearly_price ?? "", setup_fee: p.setup_fee ?? "", features: (p.features || []).join("\n"), unlocks: p.unlocks || [] });
const digits = (v) => String(v).replace(/\D/g, "").slice(0, 8);

// Plans & pricing: the subscription plans shown on the website and used for every client.
export default function PlansPage() {
  const user = useOwner();
  const api = useAdminApi("/api/admin/plans");
  const clientsApi = useAdminApi("/api/admin/clients");
  const [d, setD] = useState(null);
  const [clients, setClients] = useState([]);
  const [msg, setMsg] = useState(null);
  const closeMsg = useCallback(() => setMsg(null), []);
  const [adding, setAdding] = useState(false);

  const load = useCallback(async () => {
    const r = await api("GET");
    if (r.status === 403) return setMsg({ tone: "error", text: "This page is only for the Paytoken team." });
    if (r.ok) setD(r);
  }, [api]);
  useEffect(() => {
    if (!user) return;
    load();
    clientsApi("GET").then((r) => r.ok && setClients(r.clients));
  }, [user, load, clientsApi]);

  const act = async (body, ok) => {
    const r = await api("POST", body);
    const extra = r.shopsUpdated ? ` ${r.shopsUpdated} shop${r.shopsUpdated === 1 ? "" : "s"} on this plan got the new features.` : "";
    setMsg(r.ok ? { tone: "ok", text: ok + extra } : { tone: "error", text: r.error || "Could not save" });
    if (r.ok) await load();
    return r.ok;
  };
  const shopsOn = (p) => clients.filter((c) => !c.suspended && planOf(c.plan_name, d?.plans || [])?.key === p.key).length;
  const active = (d?.plans || []).filter((p) => p.active !== false);
  const archived = (d?.plans || []).filter((p) => p.active === false);

  return (
    <AdminShell title="Plans & pricing" subtitle="Your subscription plans. Changes show on the website's pricing page within a minute."
      actions={<>
        <a className="ad-btn" href="/pricing" target="_blank" rel="noreferrer"><ExternalLink size={16} /> View on website</a>
        <button className="ad-btn primary" onClick={() => setAdding((v) => !v)} disabled={d && !d.fromDatabase}>{adding ? <X size={16} /> : <Plus size={16} />} {adding ? "Close" : "New plan"}</button>
      </>}>
      <Toast msg={msg} onClose={closeMsg} />
      {d && !d.fromDatabase && <Notice tone="warn">These are the starting plans. To edit them, run the latest database update (paytoken-update-plans.sql) in Supabase.</Notice>}
      {!d && !msg && <p className="ad-muted">Loading…</p>}
      {d && (
        <>
          <p className="ad-muted" style={{ margin: "0 0 14px", fontSize: 14 }}>
            Leave a price empty until you decide: the website shows <strong>&quot;Price on request&quot;</strong> and a button to book a demo.
            Changing a price here doesn&apos;t change what existing clients pay; edit their plan on the Clients page if needed.
          </p>
          {adding && (
            <Panel title="New plan" icon={Plus}>
              <PlanForm initial={blank} submitLabel="Add plan" onCancel={() => setAdding(false)}
                onSave={async (plan) => { if (await act({ action: "create", plan }, `Plan "${plan.name}" added.`)) setAdding(false); }} />
            </Panel>
          )}
          {active.length === 0 ? <Panel><Empty icon={Tags} title="No plans yet">Add your first plan with “New plan”.</Empty></Panel> : (
            <div className="ad-plan-grid">
              {active.map((p, i) => (
                <Panel key={p.id || p.key} className={p.highlight ? "ad-plan-hl" : ""}
                  title={<span style={{ display: "inline-flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>{p.name}{p.badge && <Badge tone="amber">{p.badge}</Badge>}
                    {p.show_on_website ? <Badge tone="green"><Eye size={12} /> On website</Badge> : <Badge tone="gray"><EyeOff size={12} /> Hidden</Badge>}</span>}
                  actions={d.fromDatabase && <span className="ad-actions" style={{ flexWrap: "nowrap" }}>
                    <button className="ad-icon-btn" aria-label={`Move ${p.name} up`} disabled={i === 0} onClick={() => act({ action: "move", id: p.id, dir: "up" }, "Order saved.")}><ArrowUp size={15} /></button>
                    <button className="ad-icon-btn" aria-label={`Move ${p.name} down`} disabled={i === active.length - 1} onClick={() => act({ action: "move", id: p.id, dir: "down" }, "Order saved.")}><ArrowDown size={15} /></button>
                  </span>}>
                  <div className="ad-plan-summary">
                    <div><b>{p.monthly_price !== null && p.monthly_price !== undefined ? rupees(p.monthly_price) : "—"}</b><span>per month</span></div>
                    <div><b>{p.yearly_price !== null && p.yearly_price !== undefined ? rupees(p.yearly_price) : "—"}</b><span>per year{yearlySaving(p) ? ` · ${yearlySaving(p).text}` : ""}</span></div>
                    <div><b>{p.setup_fee ? rupees(p.setup_fee) : p.setup_fee === 0 ? "Free" : "—"}</b><span>setup</span></div>
                    <div><b>{shopsOn(p)}</b><span>shops on it</span></div>
                  </div>
                  {d.fromDatabase ? (
                    <PlanForm initial={toForm(p)} submitLabel="Save changes"
                      onSave={(plan) => act({ action: "update", id: p.id, plan }, `"${plan.name}" saved. The website updates within a minute.`)}
                      extra={<button type="button" className="ad-btn danger" onClick={() => confirm(`Archive "${p.name}"? It disappears from the website and the plan list. Shops already on it are not changed.`) && act({ action: "archive", id: p.id }, `"${p.name}" archived.`)}><Archive size={15} /> Archive</button>} />
                  ) : (
                    <ul className="ad-muted" style={{ margin: 0, paddingLeft: 18, fontSize: 14 }}>{(p.features || []).map((f) => <li key={f}>{f}</li>)}</ul>
                  )}
                </Panel>
              ))}
            </div>
          )}
          {archived.length > 0 && (
            <Panel title={`Archived (${archived.length})`} icon={Archive}>
              <ul className="ad-list" style={{ margin: "-14px -16px" }}>
                {archived.map((p) => <li key={p.id}><span><strong>{p.name}</strong> <span className="ad-muted">· {shopsOn(p)} shops still on it</span></span>
                  <button className="ad-btn small" onClick={() => act({ action: "restore", id: p.id }, `"${p.name}" restored.`)}><RotateCcw size={14} /> Restore</button></li>)}
              </ul>
            </Panel>
          )}
        </>
      )}
    </AdminShell>
  );
}

function PlanForm({ initial, onSave, onCancel, submitLabel, extra }) {
  const [f, setF] = useState(initial);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const m = Number(f.monthly_price), y = Number(f.yearly_price);
  const hint = f.monthly_price !== "" && f.yearly_price !== "" && m > 0
    ? (y < m * 12 ? `12 months would be ${rupees(m * 12)} → customers save ${rupees(m * 12 - y)} (${Math.round((m * 12 - y) / m)} months free)` : `Yearly isn't cheaper than 12 × monthly (${rupees(m * 12)}).`)
    : "Tip: yearly is usually 10 × the monthly price (2 months free).";
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    await onSave({ ...f, monthly_price: f.monthly_price === "" ? null : Number(f.monthly_price), yearly_price: f.yearly_price === "" ? null : Number(f.yearly_price), setup_fee: f.setup_fee === "" ? null : Number(f.setup_fee), features: f.features });
    setBusy(false);
  };
  return (
    <form onSubmit={submit} className="ad-form">
      <label>Plan name<input required minLength={2} maxLength={40} value={f.name} onChange={set("name")} placeholder="e.g. Chai" /></label>
      <label>Who it&apos;s for<input maxLength={100} value={f.tagline} onChange={set("tagline")} placeholder="e.g. For tea stalls" /></label>
      <label>Monthly price (₹)<input inputMode="numeric" value={f.monthly_price} onChange={(e) => setF({ ...f, monthly_price: digits(e.target.value) })} placeholder="Empty = price on request" /></label>
      <label>Yearly price (₹)<input inputMode="numeric" value={f.yearly_price} onChange={(e) => setF({ ...f, yearly_price: digits(e.target.value) })} placeholder="Empty = no yearly option" /></label>
      <label>One-time setup fee (₹)<input inputMode="numeric" value={f.setup_fee} onChange={(e) => setF({ ...f, setup_fee: digits(e.target.value) })} placeholder="0 = free setup" /></label>
      <label>Badge (optional)<input maxLength={30} value={f.badge} onChange={set("badge")} placeholder="e.g. Most popular" /></label>
      <p className="full ad-muted" style={{ margin: 0, fontSize: 13 }}>{hint}</p>
      <fieldset className="full ad-feature-box">
        <legend>What this plan turns on in the shop&apos;s app</legend>
        <span className="ad-muted" style={{ fontSize: 13 }}>Always included: {CORE_FEATURES.join(", ")}.</span>
        <div className="ad-feature-list">
          {FEATURE_KEYS.map((k) => (
            <label key={k} className="check"><input type="checkbox" checked={f.unlocks.includes(k)}
              onChange={() => setF({ ...f, unlocks: f.unlocks.includes(k) ? f.unlocks.filter((x) => x !== k) : FEATURE_KEYS.filter((x) => x === k || f.unlocks.includes(x)) })} />
              {FEATURES[k].label} <span className="ad-muted">· {FEATURES[k].where}</span></label>
          ))}
        </div>
        <span className="ad-muted" style={{ fontSize: 12 }}>Saving updates every shop on this plan straight away.</span>
      </fieldset>
      <label className="full">What&apos;s included, as shown on the website (one per line)<textarea rows={5} value={f.features} onChange={set("features")} /></label>
      <label className="check"><input type="checkbox" checked={f.show_on_website} onChange={set("show_on_website")} /> Show on website</label>
      <label className="check"><input type="checkbox" checked={f.highlight} onChange={set("highlight")} /> <Star size={14} /> Highlight this plan</label>
      <div className="ad-form-actions">
        <button className="ad-btn primary" disabled={busy}><Save size={16} /> {busy ? "Saving…" : submitLabel}</button>
        {onCancel && <button type="button" className="ad-btn" onClick={onCancel}>Cancel</button>}
        {extra}
      </div>
    </form>
  );
}
