"use client";
import { useCallback, useEffect, useState } from "react";
import { useOwner } from "@/components/owner/useOwner";
import OwnerHeader from "@/components/owner/OwnerHeader";
import AdminNav from "@/components/admin/AdminNav";
import { supabaseBrowser } from "@/lib/supabaseBrowser";

const STATUSES = [["new", "New"], ["contacted", "Contacted"], ["demo_done", "Demo done"], ["won", "Won 🎉"], ["lost", "Lost"]];
const when = (iso) => new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

// Private page for the Paytoken team: everyone who booked a demo on the website.
export default function LeadsPage() {
  const user = useOwner();
  const [leads, setLeads] = useState(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");

  const api = useCallback(async (method, body) => {
    const { data } = await supabaseBrowser().auth.getSession();
    return fetch("/api/leads", {
      method,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token || ""}` },
      body: body ? JSON.stringify(body) : undefined,
    });
  }, []);

  const load = useCallback(async () => {
    const r = await api("GET");
    if (r.status === 403) return setError("This page is only for the Paytoken team. Ask the admin to add your account ID to PLATFORM_ADMIN_IDS.");
    if (!r.ok) return setError("Could not load leads.");
    setLeads((await r.json()).leads);
  }, [api]);

  useEffect(() => { if (user) load(); }, [user, load]);

  const setStatus = async (id, status) => {
    setLeads((ls) => ls.map((l) => (l.id === id ? { ...l, status } : l)));
    await api("PATCH", { id, status });
  };

  if (!user) return <main className="wrap" style={{ padding: 40 }}><p className="muted">Loading…</p></main>;
  const shown = (leads || []).filter((l) => filter === "all" || l.status === filter);

  return (
    <>
      <OwnerHeader email={user.email} />
      <main className="wrap" style={{ padding: "20px 16px 60px", display: "grid", gap: 16 }}>
        <AdminNav current="/admin/leads" />
        <div className="row" style={{ justifyContent: "space-between" }}>
          <div className="row"><h1 style={{ fontSize: 30 }}>Demo requests</h1></div>
          <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter by status">
            <option value="all">All ({leads?.length || 0})</option>
            {STATUSES.map(([v, l]) => <option key={v} value={v}>{l} ({(leads || []).filter((x) => x.status === v).length})</option>)}
          </select>
        </div>
        <p className="muted" style={{ margin: 0, fontSize: 14 }}>Your account ID (for PLATFORM_ADMIN_IDS): <code>{user.id}</code></p>
        {error && <p className="err">{error}</p>}
        {!error && !leads && <p className="muted">Loading…</p>}
        {leads && shown.length === 0 && <p className="card muted">No demo requests yet.</p>}
        <div className="grid">
          {shown.map((l) => (
            <div key={l.id} className="card" style={{ display: "grid", gap: 6 }}>
              <div className="row" style={{ justifyContent: "space-between" }}>
                <strong style={{ fontSize: 18 }}>{l.shop_name}</strong>
                <span className="muted" style={{ fontSize: 13 }}>{when(l.created_at)}</span>
              </div>
              <div>{l.name} · {l.shop_type}{l.area ? ` · ${l.area}` : ""}</div>
              {l.source === "referral" && <div style={{ fontSize: 14 }}>🤝 Referred by <strong>{l.referrer_name}</strong> (<a href={`tel:+91${l.referrer_phone}`}>{l.referrer_phone}</a>)</div>}
              {l.preferred_at && <div style={{ fontSize: 14 }}>📅 Wants a demo on <strong>{when(l.preferred_at)}</strong></div>}
              {l.message && <div className="muted" style={{ fontSize: 14 }}>“{l.message}”</div>}
              <div className="row">
                <a className="btn btn-soft" href={`tel:+91${l.phone}`}>📞 {l.phone}</a>
                <a className="btn" style={{ background: "#25d366", color: "#08321a" }} target="_blank" rel="noreferrer"
                  href={`https://wa.me/91${l.phone}?text=${encodeURIComponent(`Hi ${l.name}, this is Paytoken. Thanks for booking a demo for ${l.shop_name}! When can we visit?`)}`}>WhatsApp</a>
                <select value={l.status} onChange={(e) => setStatus(l.id, e.target.value)} aria-label={`Status for ${l.shop_name}`}>
                  {STATUSES.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
                </select>
              </div>
            </div>
          ))}
        </div>
      </main>
    </>
  );
}
