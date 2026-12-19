"use client";
import { useEffect, useState } from "react";
import { HardDrive } from "lucide-react";
import { Panel, Badge } from "@/components/admin/ui";
import { useAdminApi } from "@/components/admin/useAdminApi";

// How full Paytoken's database and photo storage are. The team also gets an email at 70%.
export default function StorageMeter() {
  const api = useAdminApi("/api/admin/usage");
  const [u, setU] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => { api("GET").then((r) => (r.ok ? setU(r) : setErr(r.error || "Could not read storage use."))); }, [api]);
  const tone = (l) => (l === "critical" ? "red" : l === "warn" ? "amber" : "green");
  const word = (l) => (l === "critical" ? "Almost full" : l === "warn" ? "Getting full" : "OK");
  const Row = ({ label, m }) => (
    <div className="usage-row">
      <div className="usage-top"><strong>{label}</strong><Badge tone={tone(m.level)}>{word(m.level)}</Badge></div>
      <div className={`ad-progress usage-${m.level}`} role="progressbar" aria-valuenow={m.pct} aria-valuemax={100}><span style={{ width: `${Math.min(100, Math.max(m.pct, 1))}%` }} /></div>
      <span className="ad-muted" style={{ fontSize: 13 }}>{m.text} · {m.pct}%</span>
    </div>
  );
  return (
    <Panel title="Storage & limits" icon={HardDrive} actions={<a className="ad-btn small" href="https://supabase.com/dashboard/org/_/usage" target="_blank" rel="noreferrer">Supabase usage</a>}>
      {err && <p className="ad-muted" style={{ margin: 0 }}>{err}</p>}
      {!u && !err && <p className="ad-muted" style={{ margin: 0 }}>Loading…</p>}
      {u && (
        <div style={{ display: "grid", gap: 14 }}>
          <Row label="Database (orders, menus, shops)" m={u.db} />
          <Row label="Photos and files" m={u.files} />
          <p className="ad-muted" style={{ margin: 0, fontSize: 13 }}>
            {u.plan} · {Number(u.orders).toLocaleString("en-IN")} orders · {u.photos} food photos · {u.shops} shops
            {u.monthsLeft !== null ? ` · at this pace the database fills in about ${u.monthsLeft} months` : ""}.
            {" "}You get an email when either reaches 70%. Data sent to phones is on Supabase&apos;s Usage page.
          </p>
        </div>
      )}
    </Panel>
  );
}
