"use client";
import { useCallback, useEffect, useState } from "react";
import { useOwner } from "@/components/owner/useOwner";
import OwnerHeader from "@/components/owner/OwnerHeader";
import AdminNav from "@/components/admin/AdminNav";
import AddClient from "@/components/admin/AddClient";
import ClientCard, { clientState } from "@/components/admin/ClientCard";
import { useAdminApi } from "@/components/admin/useAdminApi";
import { rupees } from "@/lib/format";

const FILTERS = [["all", "All"], ["overdue", "⚠️ Overdue"], ["due", "🔔 Renews soon"], ["active", "✅ Active"], ["paused", "⏸️ Paused"], ["none", "No plan date"]];

// Paytoken team page: every client shop, their plan, payments, pause/resume and bank payouts.
export default function ClientsPage() {
  const user = useOwner();
  const api = useAdminApi("/api/admin/clients");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [q, setQ] = useState("");

  const load = useCallback(async () => {
    const r = await api("GET");
    if (r.status === 403) return setError("This page is only for the Paytoken team. Add your account ID to PLATFORM_ADMIN_IDS in Vercel.");
    if (!r.ok) return setError(r.error || "Could not load clients.");
    setData(r);
  }, [api]);
  useEffect(() => { if (user) load(); }, [user, load]);

  if (!user) return <main className="wrap" style={{ padding: 40 }}><p className="muted">Loading…</p></main>;
  const clients = data?.clients || [];
  const count = (k) => clients.filter((c) => clientState(c) === k).length;
  const shown = clients
    .filter((c) => filter === "all" || clientState(c) === filter)
    .filter((c) => !q || `${c.name} ${c.area} ${c.owner_email} ${c.owner_phone}`.toLowerCase().includes(q.toLowerCase()));
  const monthly = clients.filter((c) => !c.suspended && clientState(c) !== "overdue").reduce((n, c) => n + (c.plan_amount || 0), 0);
  const received = clients.reduce((n, c) => n + c.total_paid, 0);

  return (
    <>
      <OwnerHeader email={user.email} />
      <main className="wrap" style={{ padding: "20px 16px 60px", display: "grid", gap: 16 }}>
        <AdminNav current="/admin/clients" />
        <h1 style={{ fontSize: 30 }}>Clients</h1>
        {error && <p className="err">{error}</p>}
        {data && (
          <>
            <div className="mk-stats" style={{ textAlign: "left" }}>
              <div><b>{clients.length}</b><span>shops</span></div>
              <div><b>{rupees(monthly)}</b><span>plan value of active shops</span></div>
              <div><b>{rupees(received)}</b><span>received so far</span></div>
              <div><b style={{ color: count("overdue") ? "var(--red)" : undefined }}>{count("overdue")}</b><span>overdue</span></div>
            </div>
            <AddClient api={api} onDone={load} />
            <div className="row">
              <input type="search" placeholder="Search shop, area, email, phone" value={q} onChange={(e) => setQ(e.target.value)} style={{ flex: "1 1 220px" }} />
              <div className="tabs">{FILTERS.map(([k, l]) => (
                <button key={k} className="chip" aria-pressed={filter === k} onClick={() => setFilter(k)}>{l} ({k === "all" ? clients.length : count(k)})</button>
              ))}</div>
            </div>
            {shown.length === 0 && <p className="card muted">No clients here.</p>}
            <div style={{ display: "grid", gap: 14 }}>
              {shown.map((c) => <ClientCard key={c.id} c={c} api={api} reload={load} cashfree={data.cashfree} />)}
            </div>
          </>
        )}
        {!data && !error && <p className="muted">Loading…</p>}
      </main>
    </>
  );
}
