"use client";
import { indiaTime, rupees } from "@/lib/format";
import { handOver } from "@/components/kot/TokenMatch";

export default function KotTicket({ order, shopId, onPrint, onDone }) {
  const done = async () => {
    const r = await handOver(shopId, order.token);
    if (!r.ok) alert(r.message);
    onDone();
  };
  return (
    <div className="card" style={{ borderLeft: "8px solid var(--tur)", display: "flex", flexDirection: "column", gap: 10 }}>
      <div className="row" style={{ justifyContent: "space-between", alignItems: "baseline" }}>
        <span style={{ fontSize: 36, fontWeight: 800, color: "var(--red)" }}>#{order.token}</span>
        <span className="muted" style={{ fontSize: 14 }}>{indiaTime(order.paid_at)} · Paid {rupees(order.amount)}</span>
      </div>
      <ul style={{ margin: 0, paddingLeft: 20 }}>
        {order.items.map((i) => <li key={i.item_id}><strong>{i.qty}</strong> × {i.name}</li>)}
      </ul>
      <div className="row" style={{ marginTop: "auto" }}>
        <button className="btn-soft" onClick={() => onPrint(order)} aria-label={`Print KOT for token ${order.token}`}>Print</button>
        <button className="btn-ok" style={{ flex: 1 }} onClick={done}>Hand over #{order.token}</button>
      </div>
    </div>
  );
}
