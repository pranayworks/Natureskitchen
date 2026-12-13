"use client";
import { useState } from "react";
import { indiaTime, rupees } from "@/lib/format";
import { handOver } from "@/components/kot/TokenMatch";
import { supabaseBrowser } from "@/lib/supabaseBrowser";

// One paid order on the KOT screen. The pickup PIN is never shown here (customers
// can see this screen); staff type the PIN the customer tells them.
export default function KotTicket({ order, shopId, onPrint, onDone }) {
  const [msg, setMsg] = useState("");
  const [pin, setPin] = useState("");
  const ready = !!order.ready_at;
  const needsPin = !!order.has_pin;

  const markReady = async () => {
    const { data, error } = await supabaseBrowser().rpc("mark_ready", { p_shop_id: shopId, p_token: order.token });
    if (error || !data?.ok) setMsg(error?.message || data?.message);
    onDone();
  };
  const done = async (e) => {
    e.preventDefault();
    const r = await handOver(shopId, order.token, needsPin ? pin : null);
    setMsg(r.ok ? "" : r.message);
    setPin("");
    onDone();
  };

  return (
    <div className="card" style={{ borderLeft: `8px solid ${ready ? "var(--ok)" : "var(--tur)"}`, display: "flex", flexDirection: "column", gap: 10 }}>
      <div className="row" style={{ justifyContent: "space-between", alignItems: "baseline" }}>
        <span style={{ fontSize: 36, fontWeight: 800, color: "var(--red)" }}>#{order.token}</span>
        <span className="muted" style={{ fontSize: 14 }}>{indiaTime(order.paid_at)} · Paid {rupees(order.amount)}</span>
      </div>
      {ready && <span className="okmsg" style={{ fontSize: 14 }}>Ready · customer notified</span>}
      <ul style={{ margin: 0, paddingLeft: 20 }}>
        {order.items.map((i, idx) => (
          <li key={idx}>
            <strong>{i.qty}</strong> × {i.name}
            {i.notes?.length > 0 && <div className="notes" style={{ fontSize: 15 }}>{i.notes.join(" · ")}</div>}
          </li>
        ))}
      </ul>
      {msg && <p className="err" style={{ margin: 0 }}>{msg}</p>}
      <div className="row" style={{ marginTop: "auto" }}>
        <button className="btn-soft" onClick={() => onPrint(order)} aria-label={`Print KOT for token ${order.token}`}>Print</button>
        {!ready && <button className="btn-tur" onClick={markReady}>Ready</button>}
      </div>
      <form onSubmit={done} className="row" style={{ flexWrap: "nowrap" }}>
        {needsPin && (
          <input value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))} inputMode="numeric"
            placeholder="PIN" aria-label={`PIN for token ${order.token}`} style={{ width: 90, fontWeight: 800, letterSpacing: 3 }} />
        )}
        <button className="btn-ok" style={{ flex: 1 }} disabled={needsPin && pin.length !== 4}>Hand over #{order.token}</button>
      </form>
    </div>
  );
}
