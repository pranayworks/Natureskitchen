"use client";
import { use, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import CartBar from "@/components/customer/CartBar";
import PayDialog from "@/components/customer/PayDialog";
import ItemCard from "@/components/customer/ItemCard";

export default function CustomerMenu({ params }) {
  const { shopId } = use(params);
  const router = useRouter();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [cat, setCat] = useState("All");
  const [cart, setCart] = useState({});
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    fetch(`/api/shops/${shopId}/menu`)
      .then(async (r) => (r.ok ? r.json() : Promise.reject(new Error((await r.json()).error || "Shop not found"))))
      .then(setData)
      .catch((e) => setError(e.message));
  }, [shopId]);

  const items = useMemo(() => data?.items || [], [data]);
  const cats = ["All", ...new Set(items.map((i) => i.category))];
  const lines = Object.entries(cart).map(([id, qty]) => ({ item: items.find((i) => i.id === id), qty })).filter((l) => l.item);
  const change = (id, d) =>
    setCart((c) => {
      const q = Math.max(0, Math.min(20, (c[id] || 0) + d));
      const next = { ...c, [id]: q };
      if (!q) delete next[id];
      return next;
    });

  if (error) return <main className="wrap" style={{ padding: 40 }}><p className="err">{error}</p></main>;
  if (!data) return <main className="wrap" style={{ padding: 40 }}><p className="muted">Loading menu…</p></main>;
  const { shop } = data;

  return (
    <main style={{ paddingBottom: 110 }}>
      <header className="band">
        <div className="wrap" style={{ padding: "24px 16px 18px", maxWidth: 760 }}>
          <h1 style={{ fontSize: 30 }}>{shop.name}</h1>
          <p style={{ margin: "4px 0 0", opacity: 0.85 }}>{shop.area ? `${shop.area} · ` : ""}Order, pay, then collect with your token</p>
        </div>
      </header>
      {shop.payment_mode === "test" && <div className="banner">Test mode: payment is simulated, no money is charged.</div>}
      <div className="wrap" style={{ maxWidth: 760, paddingTop: 16 }}>
        {!shop.accepting_orders ? (
          <p className="card" style={{ textAlign: "center", fontSize: 18 }}>QR ordering is paused right now. Please order at the counter.</p>
        ) : (
          <>
            <div className="tabs" style={{ marginBottom: 14 }}>
              {cats.map((c) => (
                <button key={c} className="chip" aria-pressed={c === cat} onClick={() => setCat(c)}>{c}</button>
              ))}
            </div>
            <div className="grid">
              {items.filter((i) => cat === "All" || i.category === cat).map((i) => (
                <ItemCard key={i.id} item={i} qty={cart[i.id] || 0} onChange={change} />
              ))}
            </div>
          </>
        )}
      </div>
      <CartBar lines={lines} onPay={() => setPaying(true)} />
      {paying && (
        <PayDialog
          shop={shop}
          lines={lines}
          onClose={() => setPaying(false)}
          onPaid={(o) => router.push(`/s/${shopId}/o/${o.orderId}?c=${o.code}`)}
        />
      )}
    </main>
  );
}
