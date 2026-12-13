"use client";
import { use, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import { rupees } from "@/lib/format";

const statusText = {
  awaiting_payment: "Waiting for payment confirmation…",
  paid: "Paid. Show this token at the counter.",
  handed_over: "Collected. Thank you!",
  cancelled: "This order was cancelled.",
};

function TokenView({ orderId }) {
  const code = useSearchParams().get("c");
  const [o, setO] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!code) return setError("This link is incomplete.");
    let stop = false;
    let tries = 0;
    const load = async () => {
      const r = await fetch(`/api/orders/${orderId}?c=${encodeURIComponent(code)}`, { cache: "no-store" });
      if (!r.ok) return setError("Order not found.");
      const data = await r.json();
      if (stop) return;
      setO(data);
      // Keep checking while the payment is pending (up to ~3 minutes), then every 15 s until collected.
      if (data.status === "awaiting_payment" && tries++ < 60) setTimeout(load, 3000);
      else if (data.status === "paid") setTimeout(load, 15000);
    };
    load();
    return () => { stop = true; };
  }, [orderId, code]);

  if (error) return <p className="err">{error}</p>;
  if (!o) return <p className="muted">Loading…</p>;

  return (
    <div className="card" style={{ textAlign: "center", padding: 24 }}>
      <p className="muted" style={{ margin: 0 }}>{o.shopName}</p>
      {o.token ? (
        <>
          <p style={{ fontSize: 18, fontWeight: 600, marginBottom: 0 }}>Your token number</p>
          <div style={{ fontSize: 112, fontWeight: 800, lineHeight: 1, color: "var(--red)" }}>{o.token}</div>
          <p className="te">ఈ టోకెన్ నంబర్ కౌంటర్ దగ్గర చూపించండి</p>
        </>
      ) : (
        <p style={{ fontSize: 20, fontWeight: 800 }}>No token yet</p>
      )}
      <p style={{ fontWeight: 600 }}>{statusText[o.status]}</p>
      <ul style={{ listStyle: "none", padding: 0, textAlign: "left" }}>
        {o.items.map((i) => (
          <li key={i.item_id} className="row" style={{ justifyContent: "space-between", padding: "5px 0", borderBottom: "1px dashed var(--line)" }}>
            <span>{i.qty} × {i.name}</span><span>{rupees(i.qty * i.price)}</span>
          </li>
        ))}
      </ul>
      <div className="row" style={{ justifyContent: "space-between", fontWeight: 800, fontSize: 18 }}>
        <span>{o.token ? "Paid" : "Total"}</span><span>{rupees(o.amount)}</span>
      </div>
      {o.paymentRef && <p className="muted" style={{ fontSize: 12 }}>Ref {o.paymentRef}</p>}
      <Link href={`/s/${o.shopId}`} className="btn btn-soft" style={{ marginTop: 16, width: "100%" }}>Order something else</Link>
    </div>
  );
}

export default function TokenPage({ params }) {
  const { orderId } = use(params);
  return (
    <main className="wrap" style={{ maxWidth: 420, padding: "32px 16px" }}>
      <Suspense fallback={<p className="muted">Loading…</p>}>
        <TokenView orderId={orderId} />
      </Suspense>
    </main>
  );
}
