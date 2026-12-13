"use client";
import { useCallback, useEffect, useState } from "react";
import { History, Download, Search } from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import { Panel, Empty, Notice, Badge } from "@/components/admin/ui";
import { useAdminApi } from "@/components/admin/useAdminApi";
import { useOwner } from "@/components/owner/useOwner";
import { downloadCsv } from "@/lib/csv";

const TYPES = [["all", "All"], ["client", "Clients"], ["lead", "Demo requests"], ["prospect", "Field visits"], ["marketing", "Marketing"], ["testimonial", "Testimonials"], ["setting", "Settings"]];
const TONE = { client: "blue", lead: "amber", prospect: "green", marketing: "gray", testimonial: "gray", setting: "gray" };
const when = (t) => new Date(t).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

// Who did what in the team console, newest first.
export default function ActivityPage() {
  const user = useOwner();
  const api = useAdminApi("/api/admin/activity");
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const [type, setType] = useState("all");
  const [who, setWho] = useState("all");
  const [q, setQ] = useState("");

  const load = useCallback(async () => {
    const r = await api("GET");
    if (!r.ok) return setError(r.error || "Could not load.");
    setItems(r.items);
  }, [api]);
  useEffect(() => { if (user) load(); }, [user, load]);

  const people = [...new Set((items || []).map((a) => a.actor_email || "—"))];
  const shown = (items || [])
    .filter((a) => type === "all" || a.target_type === type)
    .filter((a) => who === "all" || (a.actor_email || "—") === who)
    .filter((a) => !q || `${a.action} ${a.target_name} ${a.details} ${a.actor_email}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <AdminShell title="Activity log" subtitle="Every change made in the team console: who, what and when."
      actions={<button className="ad-btn" disabled={!shown.length} onClick={() => downloadCsv("paytoken-activity.csv", [[(a) => when(a.at), "When"], ["actor_email", "Who"], ["action", "Action"], ["target_type", "Type"], ["target_name", "Name"], ["details", "Details"]], shown)}><Download size={16} /> Export</button>}>
      {error && <Notice tone="error">{error}</Notice>}
      {!items && !error && <p className="ad-muted">Loading…</p>}
      {items && (
        <>
          <div className="ad-toolbar">
            <label className="ad-search"><Search size={16} /><input type="search" placeholder="Search shop, action or person" value={q} onChange={(e) => setQ(e.target.value)} /></label>
            <select className="ad-select" value={who} onChange={(e) => setWho(e.target.value)} aria-label="Team member">
              <option value="all">Everyone</option>{people.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
            <div className="ad-seg" role="group" aria-label="Filter">
              {TYPES.map(([k, l]) => <button key={k} type="button" aria-pressed={type === k} onClick={() => setType(k)}>{l}</button>)}
            </div>
          </div>
          <Panel title={`${shown.length} entr${shown.length === 1 ? "y" : "ies"}`} icon={History}>
            {shown.length === 0 ? <Empty icon={History} title="Nothing logged yet">From now on, pauses, edits, payments, reminders and other changes show up here.</Empty> : (
              <div style={{ margin: "-14px -16px", overflowX: "auto" }}>
                <table className="ad-table">
                  <thead><tr><th>When</th><th>Who</th><th>What</th><th>Details</th></tr></thead>
                  <tbody>{shown.map((a) => (
                    <tr key={a.id}>
                      <td style={{ whiteSpace: "nowrap" }}>{when(a.at)}</td>
                      <td>{a.actor_email || "—"}</td>
                      <td><Badge tone={TONE[a.target_type] || "gray"}>{a.action}</Badge>{a.target_name ? <strong style={{ marginLeft: 6 }}>{a.target_name}</strong> : null}</td>
                      <td className="ad-muted">{a.details || "—"}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            )}
          </Panel>
        </>
      )}
    </AdminShell>
  );
}
