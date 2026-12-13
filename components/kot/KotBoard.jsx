"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { supabaseBrowser } from "@/lib/supabaseBrowser";
import { indiaToday, rupees } from "@/lib/format";
import TokenMatch from "@/components/kot/TokenMatch";
import KotTicket from "@/components/kot/KotTicket";
import KotSlip from "@/components/kot/KotSlip";

export default function KotBoard({ shop }) {
  const [orders, setOrders] = useState([]);
  const [notice, setNotice] = useState("");
  const [printing, setPrinting] = useState(null);
  const seen = useRef(null);

  const load = useCallback(async () => {
    const { data } = await supabaseBrowser()
      .from("orders")
      .select("id, token, items, amount, status, paid_at, payment_ref, ready_at, has_pin:pickup_pin")
      .eq("shop_id", shop.id)
      .eq("day", indiaToday())
      .in("status", ["paid", "handed_over"])
      .order("token");
    const list = (data || []).map((o) => ({ ...o, has_pin: !!o.has_pin }));
    const fresh = seen.current ? list.filter((o) => o.status === "paid" && !seen.current.has(o.id)) : [];
    if (fresh.length) {
      setNotice(`New paid order: token ${fresh.map((o) => "#" + o.token).join(", ")}`);
      beep();
    }
    seen.current = new Set(list.map((o) => o.id));
    setOrders(list);
  }, [shop.id]);

  useEffect(() => {
    load();
    const sb = supabaseBrowser();
    const channel = sb
      .channel(`kot-${shop.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "orders", filter: `shop_id=eq.${shop.id}` }, load)
      .subscribe();
    const poll = setInterval(load, 15000); // backup in case the live connection drops
    return () => { sb.removeChannel(channel); clearInterval(poll); };
  }, [shop.id, load]);

  const print = (o) => {
    setPrinting(o);
    setTimeout(() => window.print(), 60);
  };

  const pending = orders.filter((o) => o.status === "paid");
  const done = orders.filter((o) => o.status === "handed_over");
  const stats = [["Pending", pending.length], ["Handed over today", done.length], ["Paid today", rupees(orders.reduce((s, o) => s + o.amount, 0))]];

  return (
    <>
      <div className="no-print">
        <TokenMatch shopId={shop.id} onDone={load} />
        {notice && <p className="okmsg" role="status">{notice}</p>}
        <div className="row" style={{ gap: 32, margin: "8px 0 18px" }}>
          {stats.map(([label, value]) => (
            <div key={label}><div style={{ fontSize: 30, fontWeight: 800 }}>{value}</div><div className="muted" style={{ fontSize: 14 }}>{label}</div></div>
          ))}
        </div>
        {pending.length === 0 ? (
          <p className="card muted">No pending orders. Paid orders appear here with their token number.</p>
        ) : (
          <div className="grid">{pending.map((o) => <KotTicket key={o.id} order={o} shopId={shop.id} onPrint={print} onDone={load} />)}</div>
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

function beep() {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    osc.frequency.value = 880;
    osc.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.25);
  } catch {
    // Browsers block sound until the page has been tapped once.
  }
}
