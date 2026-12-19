"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Download, Megaphone, Wallet, Users, Target, IndianRupee, Globe, Trash2, Pencil, X, BarChart3 } from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import { Panel, Empty, Notice, Toast, Stat, Badge } from "@/components/admin/ui";
import { useAdminApi } from "@/components/admin/useAdminApi";
import { useOwner } from "@/components/owner/useOwner";
import { CHANNELS, labelOf } from "@/lib/salesConfig";
import { rupees } from "@/lib/format";
import { downloadCsv } from "@/lib/csv";

const fmt = (d) => new Date(`${d}T12:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const num = (n) => Number(n || 0).toLocaleString("en-IN");
const RANGES = [["month", "This month"], ["90", "Last 90 days"], ["all", "All time"]];

// Marketing: every campaign or activity, what it cost, who it reached and how many leads it brought.
export default function MarketingPage() {
  const user = useOwner();
  const api = useAdminApi("/api/admin/marketing");
  const [d, setD] = useState(null);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState(null);
  const closeMsg = useCallback(() => setMsg(null), []);
  const [range, setRange] = useState("month");
  const [form, setForm] = useState(null); // null | {} (new) | activity (edit)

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
    setMsg({ tone: "ok", text: ok });
    await load();
    return true;
  };

  const from = useMemo(() => {
    if (!d) return "";
    if (range === "month") return `${d.today.slice(0, 7)}-01`;
    if (range === "90") return new Date(new Date(`${d.today}T12:00:00Z`).getTime() - 90 * 86400000).toISOString().slice(0, 10);
    return "0000-00-00";
  }, [d, range]);
  const rows = useMemo(() => (d?.activities || []).filter((a) => a.done_on >= from), [d, from]);
  const sum = (k) => rows.reduce((n, a) => n + (a[k] || 0), 0);
  const webLeads = (d?.websiteLeads || []).filter((l) => l.day >= from).length;
  const byChannel = useMemo(() => {
    const m = {};
    for (const a of rows) { const c = (m[a.channel] ||= { cost: 0, leads: 0, reach: 0, count: 0 }); c.cost += a.cost; c.leads += a.leads; c.reach += a.reach; c.count += 1; }
    return Object.entries(m).sort((a, b) => b[1].leads - a[1].leads || b[1].cost - a[1].cost);
  }, [rows]);
  const maxLeads = Math.max(1, ...byChannel.map(([, c]) => c.leads));

  const exportCsv = () => downloadCsv(`paytoken-marketing-${d.today}.csv`, [
    ["done_on", "Date"], [(a) => labelOf(CHANNELS, a.channel), "Channel"], ["title", "What"], ["area", "Area"],
    ["cost", "Cost ₹"], ["reach", "Reach"], ["leads", "Leads"], ["notes", "Notes"],
  ], rows);

  return (
    <AdminShell title="Marketing" subtitle="Log every flyer, post and campaign. See what it costs and which channel brings shops."
      actions={<>
        <button className="ad-btn" onClick={exportCsv} disabled={!rows.length}><Download size={16} /> Export</button>
        <button className="ad-btn primary" onClick={() => setForm(form ? null : {})}>{form ? <X size={16} /> : <Plus size={16} />} {form ? "Close" : "Log activity"}</button>
      </>}>
      {error && <Notice tone="error">{error}</Notice>}
      <Toast msg={msg} onClose={closeMsg} />
      {!d && !error && <p className="ad-muted">Loading…</p>}
      {d && (
        <>
          <div className="ad-seg" role="group" aria-label="Period" style={{ justifySelf: "start" }}>
            {RANGES.map(([k, l]) => <button key={k} type="button" aria-pressed={range === k} onClick={() => setRange(k)}>{l}</button>)}
          </div>
          <div className="ad-stats">
            <Stat icon={Wallet} label="Spent" value={rupees(sum("cost"))} hint={`${rows.length} activities`} />
            <Stat icon={Users} label="People / shops reached" value={num(sum("reach"))} tone="blue" />
            <Stat icon={Target} label="Leads from marketing" value={num(sum("leads"))} tone="green" />
            <Stat icon={IndianRupee} label="Cost per lead" value={sum("leads") ? rupees(Math.round(sum("cost") / sum("leads"))) : "—"} />
            <Stat icon={Globe} label="Website demo requests" value={webLeads} hint="From the Book a demo and Refer forms" />
          </div>

          {form && <ActivityForm initial={form} act={act} close={() => setForm(null)} />}

          <div className="ad-grid-2">
            <Panel title="Which channel works best" icon={BarChart3}>
              {byChannel.length === 0 ? <p className="ad-muted" style={{ margin: 0 }}>Log a few activities to compare channels.</p> : (
                <div style={{ display: "grid", gap: 10 }}>
                  {byChannel.map(([ch, c]) => (
                    <div key={ch} className="ad-bar">
                      <span><strong>{labelOf(CHANNELS, ch)}</strong></span>
                      <span className="track"><span style={{ width: `${(c.leads / maxLeads) * 100}%` }} /></span>
                      <span className="ad-muted" style={{ textAlign: "right" }}>{c.leads} leads</span>
                      <span />
                      <span className="ad-muted" style={{ gridColumn: "2 / 4", fontSize: 12 }}>{rupees(c.cost)} spent · {num(c.reach)} reached · {c.leads ? `${rupees(Math.round(c.cost / c.leads))}/lead` : "no leads yet"}</span>
                    </div>
                  ))}
                </div>
              )}
            </Panel>
            <Panel title="Ideas that work for street shops" icon={Megaphone}>
              <ul style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 6, fontSize: 14 }}>
                <li>Visit at quiet hours (11 am – 3 pm) and show the live demo on your phone.</li>
                <li>A3 poster with the demo QR at tea-stall clusters, colleges and office areas.</li>
                <li>WhatsApp groups of local shop associations and markets.</li>
                <li>Refer-a-shop offer for your first happy owners.</li>
                <li>Short Instagram reels: a real 5 pm rush with tokens, in Telugu.</li>
              </ul>
            </Panel>
          </div>

          <Panel title="Activity log" icon={Megaphone}>
            <div style={{ margin: "-14px -16px" }}>
              {rows.length === 0 ? <Empty icon={Megaphone} title="Nothing logged for this period">Log what you did, where, the cost, how many people it reached and how many leads came from it.</Empty> : (
                <div className="ad-table-wrap">
                  <table className="ad-table">
                    <thead><tr><th>Date</th><th>Channel</th><th>What</th><th className="num">Cost</th><th className="num">Reach</th><th className="num">Leads</th><th /></tr></thead>
                    <tbody>
                      {rows.map((a) => (
                        <tr key={a.id}>
                          <td style={{ whiteSpace: "nowrap" }}>{fmt(a.done_on)}</td>
                          <td><Badge tone="gray">{labelOf(CHANNELS, a.channel)}</Badge></td>
                          <td><strong>{a.title}</strong>{a.area ? <div className="ad-muted" style={{ fontSize: 13 }}>{a.area}</div> : null}{a.notes ? <div className="ad-muted" style={{ fontSize: 13 }}>{a.notes}</div> : null}</td>
                          <td className="num">{rupees(a.cost)}</td>
                          <td className="num">{num(a.reach)}</td>
                          <td className="num">{num(a.leads)}</td>
                          <td style={{ whiteSpace: "nowrap" }}>
                            <button className="ad-icon-btn" aria-label={`Edit ${a.title}`} onClick={() => setForm(a)}><Pencil size={15} /></button>{" "}
                            <button className="ad-icon-btn" aria-label={`Delete ${a.title}`} onClick={() => confirm(`Delete "${a.title}"?`) && act({ action: "delete", id: a.id }, "Deleted.")}><Trash2 size={15} /></button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </Panel>
        </>
      )}
    </AdminShell>
  );
}

function ActivityForm({ initial, act, close }) {
  const editing = !!initial.id;
  const [f, setF] = useState({
    doneOn: initial.done_on || new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 10), channel: initial.channel || "flyer", title: initial.title || "",
    area: initial.area || "", cost: String(initial.cost ?? ""), reach: String(initial.reach ?? ""), leads: String(initial.leads ?? ""), notes: initial.notes || "",
  });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const digits = (k) => (e) => setF({ ...f, [k]: e.target.value.replace(/\D/g, "") });
  const submit = async (e) => {
    e.preventDefault();
    const body = { action: editing ? "update" : "create", id: initial.id, ...f, cost: Number(f.cost || 0), reach: Number(f.reach || 0), leads: Number(f.leads || 0) };
    if (await act(body, editing ? "Saved." : "Activity logged.")) close();
  };
  return (
    <Panel title={editing ? "Edit activity" : "Log a marketing activity"} icon={editing ? Pencil : Plus}>
      <form className="ad-form" onSubmit={submit}>
        <label>Date<input type="date" required value={f.doneOn} onChange={set("doneOn")} /></label>
        <label>Channel<select value={f.channel} onChange={set("channel")}>{CHANNELS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <label className="full">What did you do?<input required minLength={2} maxLength={120} value={f.title} onChange={set("title")} placeholder="e.g. 200 flyers at Ameerpet tea stalls" /></label>
        <label>Area<input maxLength={100} value={f.area} onChange={set("area")} placeholder="e.g. Ameerpet" /></label>
        <label>Cost (₹)<input inputMode="numeric" value={f.cost} onChange={digits("cost")} placeholder="0" /></label>
        <label>People / shops reached<input inputMode="numeric" value={f.reach} onChange={digits("reach")} placeholder="200" /></label>
        <label>Leads it brought<input inputMode="numeric" value={f.leads} onChange={digits("leads")} placeholder="0" /></label>
        <label className="full">Notes<input maxLength={1000} value={f.notes} onChange={set("notes")} placeholder="What worked, what didn't" /></label>
        <div className="ad-form-actions"><button className="ad-btn primary">{editing ? "Save" : <><Plus size={16} /> Log activity</>}</button><button type="button" className="ad-btn" onClick={close}>Cancel</button></div>
      </form>
    </Panel>
  );
}
