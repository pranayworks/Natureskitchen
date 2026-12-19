"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Download, Search, Phone, MessageCircle, Pencil, Trash2, CalendarCheck, Footprints, MapPin, CalendarClock, Target, X, History } from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import { Panel, Empty, Progress, Notice, Toast, Badge, Stat } from "@/components/admin/ui";
import { useAdminApi } from "@/components/admin/useAdminApi";
import { useOwner } from "@/components/owner/useOwner";
import { BUSINESS_TYPES, TYPE_KEYS, typeLabel } from "@/lib/businessTypes";
import { PROSPECT_STATUSES, PROSPECT_SOURCES, labelOf } from "@/lib/salesConfig";
import { rupees } from "@/lib/format";
import { downloadCsv } from "@/lib/csv";

const TONE = { to_visit: "gray", visited: "blue", interested: "amber", demo_done: "purple", won: "green", lost: "red" };
const fmt = (d) => (d ? new Date(`${d}T12:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "—");
const blank = { shopName: "", ownerName: "", phone: "", area: "", businessType: "tea", status: "to_visit", source: "walk_in", expectedValue: "", nextFollowUp: "", notes: "", visitedNow: false, visitNote: "" };
function weekStart(today) { const d = new Date(`${today}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); }

// Field visits: every shop you plan to visit or have visited, follow-ups, and the weekly target.
export default function VisitsPage() {
  const user = useOwner();
  const api = useAdminApi("/api/admin/sales");
  const [d, setD] = useState(null);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState(null);
  const closeMsg = useCallback(() => setMsg(null), []);
  const [filter, setFilter] = useState("open");
  const [q, setQ] = useState("");
  const [adding, setAdding] = useState(false);

  const load = useCallback(async () => {
    const r = await api("GET");
    if (r.status === 403) return setError("This page is only for the Paytoken team.");
    if (!r.ok) return setError(r.error || "Could not load.");
    setD(r);
  }, [api]);
  useEffect(() => { if (user) load(); }, [user, load]);

  const act = async (body, ok) => {
    const r = await api("POST", body);
    if (!r.ok) { setMsg({ tone: "error", text: r.error || "Something went wrong" }); return false; }
    if (ok) setMsg({ tone: "ok", text: ok });
    await load();
    return true;
  };

  const today = d?.today || "";
  const list = useMemo(() => {
    if (!d) return [];
    const term = q.trim().toLowerCase();
    return d.prospects
      .filter((p) => filter === "all" ? true : filter === "open" ? !["won", "lost"].includes(p.status) : filter === "due" ? p.next_follow_up && p.next_follow_up <= today && !["won", "lost"].includes(p.status) : p.status === filter)
      .filter((p) => !term || `${p.shop_name} ${p.owner_name} ${p.phone} ${p.area} ${p.notes}`.toLowerCase().includes(term))
      .sort((a, b) => (a.next_follow_up || "9999").localeCompare(b.next_follow_up || "9999"));
  }, [d, filter, q, today]);

  const week = d ? weekStart(today) : "";
  const visitsThisWeek = d ? d.visits.filter((v) => v.visited_on >= week).length : 0;
  const target = Number(d?.settings?.visits_per_week || 0);
  const due = d ? d.prospects.filter((p) => p.next_follow_up && p.next_follow_up <= today && !["won", "lost"].includes(p.status)).length : 0;
  const won = d ? d.prospects.filter((p) => p.status === "won").length : 0;
  const closed = d ? d.prospects.filter((p) => ["won", "lost"].includes(p.status)).length : 0;
  const names = useMemo(() => Object.fromEntries((d?.prospects || []).map((p) => [p.id, p.shop_name])), [d]);

  const exportCsv = () => downloadCsv(`paytoken-field-visits-${today}.csv`, [
    ["shop_name", "Shop"], ["owner_name", "Owner"], ["phone", "Phone"], ["area", "Area"], [(p) => typeLabel(p.business_type), "Type"],
    [(p) => labelOf(PROSPECT_STATUSES, p.status), "Status"], [(p) => labelOf(PROSPECT_SOURCES, p.source), "Source"], ["visit_count", "Visits"],
    ["last_visited_on", "Last visit"], ["next_follow_up", "Next follow-up"], ["expected_value", "Expected ₹/month"], ["notes", "Notes"],
  ], list);

  const setTarget = async () => {
    const v = prompt("How many shop visits do you want to make each week?", String(target || 20));
    if (v !== null && /^\d+$/.test(v.trim())) act({ action: "setTarget", key: "visits_per_week", value: Number(v) }, "Weekly target saved.");
  };

  return (
    <AdminShell title="Field visits" subtitle="Plan which shops to visit, log each visit, and never miss a follow-up."
      actions={<>
        <button className="ad-btn" onClick={exportCsv} disabled={!list.length}><Download size={16} /> Export</button>
        <button className="ad-btn primary" onClick={() => setAdding((v) => !v)}>{adding ? <X size={16} /> : <Plus size={16} />} {adding ? "Close" : "Add shop"}</button>
      </>}>
      {error && <Notice tone="error">{error}</Notice>}
      <Toast msg={msg} onClose={closeMsg} />
      {!d && !error && <p className="ad-muted">Loading…</p>}
      {d && (
        <>
          <div className="ad-stats">
            <div className="ad-stat">
              <div className="ad-stat-head"><span className="ad-stat-icon"><Footprints size={18} strokeWidth={1.8} /></span><span>Visits this week</span>
                <button className="ad-btn small" style={{ marginLeft: "auto" }} onClick={setTarget}><Target size={14} /> {target ? `Goal ${target}` : "Set goal"}</button></div>
              <div className="ad-stat-value">{visitsThisWeek}{target ? <span className="ad-muted" style={{ fontSize: 16 }}> / {target}</span> : null}</div>
              {target > 0 && <Progress value={visitsThisWeek} max={target} />}
            </div>
            <Stat icon={CalendarClock} label="Follow-ups due" value={due} tone={due ? "amber" : undefined} hint="Today or late" />
            <Stat icon={MapPin} label="Shops still to visit" value={d.prospects.filter((p) => p.status === "to_visit").length} />
            <Stat icon={Target} label="Win rate" value={closed ? `${Math.round((won / closed) * 100)}%` : "—"} hint={`${won} won of ${closed} decided`} tone="green" />
          </div>

          {adding && <AddProspect act={act} done={() => setAdding(false)} />}

          <div className="ad-pipeline">
            {PROSPECT_STATUSES.map(([k, label]) => (
              <button key={k} type="button" className="ad-pipe" aria-pressed={filter === k} onClick={() => setFilter(filter === k ? "open" : k)}>
                <b>{d.prospects.filter((p) => p.status === k).length}</b><span>{label}</span>
              </button>
            ))}
          </div>

          <div className="ad-toolbar">
            <label className="ad-search"><Search size={16} /><input type="search" placeholder="Search shop, owner, phone, area or notes" value={q} onChange={(e) => setQ(e.target.value)} /></label>
            <div className="ad-seg" role="group" aria-label="Show">
              {[["open", "Open"], ["due", `Due (${due})`], ["all", "All"]].map(([k, l]) => <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)}>{l}</button>)}
            </div>
          </div>

          <Panel title={`${list.length} shop${list.length === 1 ? "" : "s"}`} icon={MapPin} className="">
            <div style={{ margin: "-14px -16px" }}>
              {list.length === 0 ? <Empty icon={Footprints} title="No shops here yet">Add the shops you plan to visit: name, area and phone. Log each visit and set a follow-up date.</Empty>
                : list.map((p) => <ProspectRow key={p.id} p={p} today={today} act={act} />)}
            </div>
          </Panel>

          <Panel title="Recent visits" icon={History}>
            {d.visits.length === 0 ? <p className="ad-muted" style={{ margin: 0 }}>Visits you log appear here.</p> : (
              <ul className="ad-list" style={{ margin: "-14px -16px" }}>
                {d.visits.slice(0, 15).map((v) => <li key={v.id}><span><strong>{names[v.prospect_id] || "Shop"}</strong>{v.note ? <span className="ad-muted"> · {v.note}</span> : null}</span><span className="ad-muted">{fmt(v.visited_on)}</span></li>)}
              </ul>
            )}
          </Panel>
        </>
      )}
    </AdminShell>
  );
}

function AddProspect({ act, done }) {
  const [f, setF] = useState(blank);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    if (await act({ action: "create", ...f, expectedValue: Number(f.expectedValue || 0) }, `${f.shopName} added.`)) { setF(blank); done(); }
  };
  return (
    <Panel title="Add a shop to visit" icon={Plus}>
      <form className="ad-form" onSubmit={submit}>
        <label>Shop name<input required minLength={2} maxLength={100} value={f.shopName} onChange={set("shopName")} /></label>
        <label>Owner&apos;s name<input maxLength={80} value={f.ownerName} onChange={set("ownerName")} /></label>
        <label>Phone<input inputMode="numeric" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value.replace(/\D/g, "").slice(0, 10) })} placeholder="9876543210" /></label>
        <label>Area<input maxLength={100} value={f.area} onChange={set("area")} placeholder="e.g. Ameerpet" /></label>
        <label>Type of shop<select value={f.businessType} onChange={set("businessType")}>{TYPE_KEYS.map((k) => <option key={k} value={k}>{BUSINESS_TYPES[k].label}</option>)}</select></label>
        <label>Status<select value={f.status} onChange={set("status")}>{PROSPECT_STATUSES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <label>How you found them<select value={f.source} onChange={set("source")}>{PROSPECT_SOURCES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <label>Expected plan (₹/month)<input inputMode="numeric" value={f.expectedValue} onChange={(e) => setF({ ...f, expectedValue: e.target.value.replace(/\D/g, "") })} placeholder="499" /></label>
        <label>Next follow-up<input type="date" value={f.nextFollowUp} onChange={set("nextFollowUp")} /></label>
        <label className="full">Notes<textarea rows={2} maxLength={4000} value={f.notes} onChange={set("notes")} placeholder="e.g. Busy 5–7 pm, owner's son decides, loses ₹2,000 a month to khata" /></label>
        <label className="full check"><input type="checkbox" checked={f.visitedNow} onChange={set("visitedNow")} /> I visited this shop today (counts towards this week&apos;s visits)</label>
        <div className="ad-form-actions"><button className="ad-btn primary"><Plus size={16} /> Add shop</button><button type="button" className="ad-btn" onClick={done}>Cancel</button></div>
      </form>
    </Panel>
  );
}

function ProspectRow({ p, today, act }) {
  const [panel, setPanel] = useState("");
  const late = p.next_follow_up && p.next_follow_up < today && !["won", "lost"].includes(p.status);
  const dueToday = p.next_follow_up === today && !["won", "lost"].includes(p.status);
  return (
    <div className="ad-row">
      <div className="ad-row-head">
        <div>
          <div className="ad-row-title">{p.shop_name}</div>
          <div className="ad-row-sub">
            {p.owner_name && <span>{p.owner_name}</span>}
            {p.area && <span><MapPin size={13} /> {p.area}</span>}
            <span>{typeLabel(p.business_type)}</span>
            <span>{labelOf(PROSPECT_SOURCES, p.source)}</span>
          </div>
        </div>
        <div className="ad-actions" style={{ alignItems: "center" }}>
          {late && <Badge tone="red">Follow-up late · {fmt(p.next_follow_up)}</Badge>}
          {dueToday && <Badge tone="amber">Follow up today</Badge>}
          <select value={p.status} onChange={(e) => act({ action: "update", id: p.id, status: e.target.value }, `Status updated.`)} aria-label={`Status for ${p.shop_name}`} style={{ minHeight: 32 }}>
            {PROSPECT_STATUSES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          <Badge tone={TONE[p.status]}>{labelOf(PROSPECT_STATUSES, p.status)}</Badge>
        </div>
      </div>
      <dl className="ad-facts">
        <div><dt>Visits</dt><dd>{p.visit_count}{p.last_visited_on ? ` · last ${fmt(p.last_visited_on)}` : ""}</dd></div>
        <div><dt>Next follow-up</dt><dd>{fmt(p.next_follow_up)}</dd></div>
        <div><dt>Expected plan</dt><dd>{p.expected_value ? `${rupees(p.expected_value)}/month` : "—"}</dd></div>
        {p.phone && <div><dt>Phone</dt><dd>{p.phone}</dd></div>}
      </dl>
      {p.notes && <p style={{ margin: 0, fontSize: 14, whiteSpace: "pre-wrap" }} className="ad-muted">{p.notes}</p>}
      <div className="ad-actions">
        <button className="ad-btn small dark" onClick={() => setPanel(panel === "visit" ? "" : "visit")}><CalendarCheck size={14} /> Log visit</button>
        {p.phone && <a className="ad-btn small" href={`tel:+91${p.phone}`}><Phone size={14} /> Call</a>}
        {p.phone && <a className="ad-btn small whatsapp" target="_blank" rel="noreferrer" href={`https://wa.me/91${p.phone}?text=${encodeURIComponent(`Hi${p.owner_name ? ` ${p.owner_name}` : ""}, this is Paytoken. Thanks for your time at ${p.shop_name}!`)}`}><MessageCircle size={14} /> WhatsApp</a>}
        <button className="ad-btn small" onClick={() => setPanel(panel === "edit" ? "" : "edit")}><Pencil size={14} /> Edit</button>
        <button className="ad-btn small danger" onClick={() => confirm(`Delete ${p.shop_name} and its visit history?`) && act({ action: "delete", id: p.id }, "Deleted.")}><Trash2 size={14} /> Delete</button>
      </div>
      {panel === "visit" && <LogVisit p={p} act={act} close={() => setPanel("")} />}
      {panel === "edit" && <EditProspect p={p} act={act} close={() => setPanel("")} />}
    </div>
  );
}

function LogVisit({ p, act, close }) {
  const [f, setF] = useState({ note: "", status: p.status === "to_visit" ? "visited" : p.status, nextFollowUp: "" });
  const submit = async (e) => {
    e.preventDefault();
    if (await act({ action: "logVisit", id: p.id, ...f }, `Visit to ${p.shop_name} logged.`)) close();
  };
  return (
    <form className="ad-form ad-sub-panel" onSubmit={submit}>
      <label className="full">What happened?<input maxLength={500} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="e.g. Showed demo, owner wants to see it at 5 pm rush" /></label>
      <label>Status now<select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}>{PROSPECT_STATUSES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
      <label>Next follow-up<input type="date" value={f.nextFollowUp} onChange={(e) => setF({ ...f, nextFollowUp: e.target.value })} /></label>
      <div className="ad-form-actions"><button className="ad-btn primary"><CalendarCheck size={16} /> Save visit</button><button type="button" className="ad-btn" onClick={close}>Cancel</button></div>
    </form>
  );
}

function EditProspect({ p, act, close }) {
  const [f, setF] = useState({ shopName: p.shop_name, ownerName: p.owner_name, phone: p.phone, area: p.area, businessType: p.business_type, source: p.source, expectedValue: String(p.expected_value || ""), nextFollowUp: p.next_follow_up || "", notes: p.notes, lostReason: p.lost_reason });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    if (await act({ action: "update", id: p.id, ...f, expectedValue: Number(f.expectedValue || 0) }, "Saved.")) close();
  };
  return (
    <form className="ad-form ad-sub-panel" onSubmit={submit}>
      <label>Shop name<input required minLength={2} maxLength={100} value={f.shopName} onChange={set("shopName")} /></label>
      <label>Owner&apos;s name<input maxLength={80} value={f.ownerName} onChange={set("ownerName")} /></label>
      <label>Phone<input inputMode="numeric" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value.replace(/\D/g, "").slice(0, 10) })} /></label>
      <label>Area<input maxLength={100} value={f.area} onChange={set("area")} /></label>
      <label>Type<select value={f.businessType} onChange={set("businessType")}>{TYPE_KEYS.map((k) => <option key={k} value={k}>{BUSINESS_TYPES[k].label}</option>)}</select></label>
      <label>Source<select value={f.source} onChange={set("source")}>{PROSPECT_SOURCES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
      <label>Expected plan (₹/month)<input inputMode="numeric" value={f.expectedValue} onChange={(e) => setF({ ...f, expectedValue: e.target.value.replace(/\D/g, "") })} /></label>
      <label>Next follow-up<input type="date" value={f.nextFollowUp} onChange={set("nextFollowUp")} /></label>
      {p.status === "lost" && <label className="full">Why lost?<input maxLength={200} value={f.lostReason} onChange={set("lostReason")} placeholder="e.g. Too expensive, uses another app" /></label>}
      <label className="full">Notes<textarea rows={3} maxLength={4000} value={f.notes} onChange={set("notes")} /></label>
      <div className="ad-form-actions"><button className="ad-btn primary">Save</button><button type="button" className="ad-btn" onClick={close}>Cancel</button></div>
    </form>
  );
}
