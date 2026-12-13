"use client";
import { useEffect, useRef, useState } from "react";
import { rupees } from "@/lib/format";

const overlay = { position: "fixed", inset: 0, background: "rgb(0 0 0 / .55)", display: "grid", placeItems: "center", padding: 16, zIndex: 10 };

export default function PayDialog({ shop, lines, onClose, onPaid }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const payRef = useRef(null);
  const total = lines.reduce((s, l) => s + l.qty * l.item.price, 0);
  const test = shop.payment_mode === "test";

  useEffect(() => {
    payRef.current?.focus();
    const esc = (e) => e.key === "Escape" && !busy && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [busy, onClose]);

  const pay = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shopId: shop.id, lines: lines.map((l) => ({ itemId: l.item.id, qty: l.qty })) }),
      });
      const order = await res.json();
      if (!res.ok) throw new Error(order.error || "Could not place the order");
      if (order.mode === "phonepe") {
        window.location.href = order.redirectUrl; // PhonePe checkout, then back to the token page
        return;
      }
      const t = await fetch(`/api/orders/${order.orderId}/test-pay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: order.code }),
      });
      if (!t.ok) throw new Error((await t.json()).error || "Payment failed");
      onPaid(order);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  return (
    <div style={overlay} role="dialog" aria-modal="true" aria-labelledby="pay-title" onClick={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <div className="card" style={{ width: "min(440px, 100%)", padding: 22 }}>
        <h2 id="pay-title" style={{ fontSize: 24, marginBottom: 6 }}>Your order</h2>
        <p className="muted" style={{ marginTop: 0 }}>Your token number appears as soon as the payment is confirmed.</p>
        <ul style={{ listStyle: "none", padding: 0, margin: "0 0 10px" }}>
          {lines.map((l) => (
            <li key={l.item.id} className="row" style={{ justifyContent: "space-between", padding: "6px 0", borderBottom: "1px dashed var(--line)" }}>
              <span>{l.item.name} × {l.qty}</span><span>{rupees(l.qty * l.item.price)}</span>
            </li>
          ))}
        </ul>
        <div className="row" style={{ justifyContent: "space-between", fontWeight: 800, fontSize: 20, marginBottom: 12 }}>
          <span>Total</span><span>{rupees(total)}</span>
        </div>
        {test && <p className="muted" style={{ fontSize: 14 }}>Test mode: tapping Pay simulates a successful UPI payment.</p>}
        {error && <p className="err" role="alert">{error}</p>}
        <div className="row">
          <button className="btn-soft" onClick={onClose} disabled={busy}>Back</button>
          <button ref={payRef} className="btn-ok" style={{ flex: 1, fontSize: 17, minHeight: 48 }} onClick={pay} disabled={busy}>
            {busy ? "Processing…" : `Pay ${rupees(total)} by UPI`}
          </button>
        </div>
      </div>
    </div>
  );
}
