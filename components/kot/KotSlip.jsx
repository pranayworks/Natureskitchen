import { indiaTime, rupees } from "@/lib/format";

// Printed on a 58mm thermal printer. Hidden on screen (see .slip in globals.css).
export default function KotSlip({ order, shopName }) {
  if (!order) return null;
  const line = { display: "flex", justifyContent: "space-between" };
  return (
    <div className="slip">
      <div style={{ textAlign: "center", fontWeight: 700 }}>{shopName}</div>
      <div style={{ textAlign: "center" }}>KOT · {indiaTime(order.paid_at)}</div>
      <div style={{ textAlign: "center", fontSize: 28, fontWeight: 700, margin: "4px 0" }}>TOKEN {order.token}</div>
      <div style={{ borderTop: "1px dashed #000" }} />
      {order.items.map((i, idx) => (
        <div key={idx}>
          <div style={line}><span>{i.qty} x {i.name}</span><span>{rupees(i.qty * i.price)}</span></div>
          {i.notes?.length > 0 && <div style={{ fontWeight: 700 }}>  * {i.notes.join(", ")}</div>}
        </div>
      ))}
      <div style={{ borderTop: "1px dashed #000" }} />
      {order.payment_mode === "cash" && !order.cash_received_at ? (
        <>
          <div style={{ ...line, fontWeight: 700, fontSize: 16 }}><span>CASH - COLLECT</span><span>{rupees(order.amount)}</span></div>
          <div style={{ textAlign: "center", fontWeight: 700 }}>** COLLECT CASH BEFORE HANDING OVER **</div>
        </>
      ) : (
        <>
          <div style={{ ...line, fontWeight: 700 }}><span>{order.payment_mode === "cash" ? "PAID (CASH)" : "PAID"}</span><span>{rupees(order.amount)}</span></div>
          {order.payment_mode !== "cash" && <div style={{ textAlign: "center" }}>{order.payment_ref}</div>}
        </>
      )}
    </div>
  );
}
