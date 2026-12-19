"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { hasFeature } from "@/lib/features";
import { selectCompat } from "@/lib/dbCompat";
import { supabaseBrowser } from "@/lib/supabaseBrowser";
import { indiaToday, rupees } from "@/lib/format";
import TokenMatch from "@/components/kot/TokenMatch";
import KotTicket from "@/components/kot/KotTicket";
import KotSlip from "@/components/kot/KotSlip";
import NewOrderAlert from "@/components/kot/NewOrderAlert";
import SoldOutPanel from "@/components/kot/SoldOutPanel";
import WaiterCalls from "@/components/kot/WaiterCalls";
import { isUpcoming } from "@/lib/schedule";

export default function KotBoard({ shop }) {
  const [orders, setOrders] = useState([]);
  const [unseen, setUnseen] = useState([]); // new paid tokens staff haven't acknowledged
  const [printing, setPrinting] = useState(null);
  const seen = useRef(null);
  const [offline, setOffline] = useState(null); // time of the last good refresh while the internet is down
  const cacheKey = `pt_kot_${shop.id}`;

  const load = useCallback(async () => {
    let data = null, failed = false;
    try {
      // Gives up after 8 s: without internet the request can keep retrying for a long time.
      const r = await Promise.race([
        selectCompat((c) => supabaseBrowser().from("orders").select(c)
          .eq("shop_id", shop.id).eq("day", indiaToday()).in("status", ["paid", "handed_over"]).order("token"),
          "id, token, items, amount, status, paid_at, payment_ref, ready_at, payment_mode, cash_received_at, table_no, pickup_at", ["cash_received_at", "table_no", "pickup_at"]),
        new Promise((resolve) => setTimeout(() => resolve({ error: { message: "timeout" } }), 8000)),
      ]);
      if (r.error) failed = true; else data = r.data;
    } catch { failed = true; }
    // Internet drop: keep showing the last orders we had (saved on this device) instead of a blank screen.
    if (failed || (typeof navigator !== "undefined" && navigator.onLine === false)) {
      try {
        const saved = JSON.parse(localStorage.getItem(cacheKey) || "null");
        if (saved?.day === indiaToday()) { setOrders(saved.orders); setOffline(saved.at); }
        else setOffline(Date.now());
      } catch { setOffline(Date.now()); }
      return;
    }
    setOffline(null);
    try { localStorage.setItem(cacheKey, JSON.stringify({ day: indiaToday(), at: Date.now(), orders: data || [] })); } catch {}
    const list = data || [];
    // Orders already on screen when the KOT opens don't ring; only ones that arrive after.
    const fresh = seen.current ? list.filter((o) => o.status === "paid" && !seen.current.has(o.id)) : [];
    seen.current = new Set(list.map((o) => o.id));
    const stillPaid = new Set(list.filter((o) => o.status === "paid").map((o) => o.token));
    setUnseen((u) => [...u.filter((t) => stillPaid.has(t)), ...fresh.map((o) => o.token)]);
    setOrders(list);
  }, [shop.id, cacheKey]);

  useEffect(() => {
    load();
    const sb = supabaseBrowser();
    const channel = sb
      .channel(`kot-${shop.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "orders", filter: `shop_id=eq.${shop.id}` }, load)
      .subscribe();
    const poll = setInterval(load, 15000); // backup in case the live connection drops
    window.addEventListener("online", load);
    window.addEventListener("offline", load);
    return () => { sb.removeChannel(channel); clearInterval(poll); window.removeEventListener("online", load); window.removeEventListener("offline", load); };
  }, [shop.id, load]);

  const print = (o) => {
    setPrinting(o);
    setTimeout(() => window.print(), 60);
  };

  const [, tick] = useState(0);
  useEffect(() => { const id = setInterval(() => tick((n) => n + 1), 60000); return () => clearInterval(id); }, []); // later orders move up on time
  const pending = orders.filter((o) => o.status === "paid" && !isUpcoming(o));
  const upcoming = orders.filter((o) => o.status === "paid" && isUpcoming(o)).sort((a, b) => new Date(a.pickup_at) - new Date(b.pickup_at));
  const done = orders.filter((o) => o.status === "handed_over");
  const stats = [["Pending", pending.length], ...(upcoming.length ? [["For later today", upcoming.length]] : []), ["Handed over today", done.length], ["Paid today", rupees(orders.reduce((s, o) => s + o.amount, 0))]];

  return (
    <>
      <div className="no-print">
        {offline && (
          <div className="kot-offline" role="alert">
            📡 No internet. Showing orders saved at {new Date(offline).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" })}. New orders will appear as soon as the internet is back.
          </div>
        )}
        <NewOrderAlert pending={unseen} onSeen={() => setUnseen([])} />
        {hasFeature(shop, "tables") && Number(shop.table_count || 0) > 0 && <WaiterCalls shopId={shop.id} />}
        <TokenMatch shopId={shop.id} onDone={load} />
        <SoldOutPanel shopId={shop.id} />
        <div className="row" style={{ gap: 32, margin: "8px 0 18px" }}>
          {stats.map(([label, value]) => (
            <div key={label}><div style={{ fontSize: 30, fontWeight: 800 }}>{value}</div><div className="muted" style={{ fontSize: 14 }}>{label}</div></div>
          ))}
        </div>
        {pending.length === 0 ? (
          <p className="card muted">No pending orders. Paid orders appear here with their token number.</p>
        ) : (
          <div className="grid">{pending.map((o) => <KotTicket key={o.id} order={o} shopId={shop.id} onPrint={hasFeature(shop, "print") ? print : null} onDone={load} />)}</div>
        )}
        {upcoming.length > 0 && (
          <>
            <h3 style={{ margin: "28px 0 4px" }}>⏰ For later today</h3>
            <p className="muted" style={{ margin: "0 0 10px", fontSize: 14 }}>Already paid. Each one moves up to the list above 20 minutes before its time.</p>
            <div className="grid">{upcoming.map((o) => <KotTicket key={o.id} order={o} shopId={shop.id} onPrint={hasFeature(shop, "print") ? print : null} onDone={load} />)}</div>
          </>
        )}
        <h3 style={{ margin: "28px 0 8px" }}>Handed over today</h3>
        <div className="row" style={{ gap: 6 }}>
          {done.length ? done.map((o) => (
            <span key={o.id} className="btn-soft" style={{ padding: "4px 10px", borderRadius: 8, fontWeight: 600 }}>#{o.token} · {rupees(o.amount)}</span>
          )) : <span className="muted">None yet.</span>}
        </div>
      </div>
      <KotSlip order={printing} shopName={shop.name} />
    </>
  );
}

