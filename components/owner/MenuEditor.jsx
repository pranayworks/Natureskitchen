"use client";
import { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabaseBrowser";
import { BUSINESS_TYPES } from "@/lib/businessTypes";
import MenuRow from "@/components/owner/MenuRow";
import GrowthSettings from "@/components/owner/GrowthSettings";
import ShopHours from "@/components/owner/ShopHours";

export default function MenuEditor({ shop, onShopChange }) {
  const [items, setItems] = useState(null);
  const [form, setForm] = useState({ name: "", category: "Tea", price: "" });
  const [error, setError] = useState("");
  const sb = supabaseBrowser();

  const load = useCallback(async () => {
    const { data } = await supabaseBrowser().from("menu_items").select("*").eq("shop_id", shop.id).order("sort_order").order("name");
    setItems(data || []);
  }, [shop.id]);
  useEffect(() => { load(); }, [load]);

  const run = async (promise) => {
    const { error: err } = await promise;
    setError(err ? err.message : "");
    load();
  };

  const addStarter = () =>
    run(sb.from("menu_items").insert((BUSINESS_TYPES[shop.business_type] || BUSINESS_TYPES.tea).menu.map(([name, category, price, counterOnly], i) => ({
      shop_id: shop.id, name, category, price, counter_only: !!counterOnly, sort_order: i,
    }))));

  const add = (e) => {
    e.preventDefault();
    run(sb.from("menu_items").insert({
      shop_id: shop.id, name: form.name.trim(), category: form.category.trim() || "Other",
      price: Math.max(0, parseInt(form.price, 10) || 0), sort_order: items?.length || 0,
    }));
    setForm({ ...form, name: "", price: "" });
  };

  const toggleOrders = async (v) => {
    await sb.from("shops").update({ accepting_orders: v }).eq("id", shop.id);
    onShopChange();
  };

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div className="card row">
        <label className="row" style={{ gap: 8, fontWeight: 700 }}>
          <input type="checkbox" checked={shop.accepting_orders} onChange={(e) => toggleOrders(e.target.checked)} style={{ width: 22, minHeight: 22 }} />
          Taking QR orders
        </label>
        <span className="muted" style={{ fontSize: 14 }}>
          Payments: {shop.payment_mode === "test" ? "test mode (no real money)" : shop.payment_mode === "cashfree" ? "live Cashfree" : "live PhonePe"}
        </span>
      </div>
      <ShopHours shop={shop} onChange={onShopChange} />
      {items && <GrowthSettings shop={shop} items={items} onChange={onShopChange} />}
      <div>
        <h2 style={{ fontSize: 24 }}>Menu</h2>
        <p className="muted">Changes show on the customer menu at once. Mark items like cigarettes &quot;Counter only&quot;: customers see them but pay at the counter.</p>
      </div>
      {error && <p className="err">{error}</p>}
      {items?.length === 0 && (
        <div className="card">
          <p style={{ marginTop: 0 }}>No items yet. Start with a sample {(BUSINESS_TYPES[shop.business_type] || BUSINESS_TYPES.tea).label.toLowerCase()} menu and edit the prices, or add items one by one.</p>
          {(BUSINESS_TYPES[shop.business_type] || BUSINESS_TYPES.tea).menu.length > 0 && (
            <button className="btn-red" onClick={addStarter}>Add sample {(BUSINESS_TYPES[shop.business_type] || BUSINESS_TYPES.tea).label.toLowerCase()} menu</button>
          )}
        </div>
      )}
      {items?.length > 0 && (
        <div className="card" style={{ padding: 0 }}>
          {items.map((it) => <MenuRow key={it.id} item={it} onSave={(patch) => run(sb.from("menu_items").update(patch).eq("id", it.id))}
            onDelete={() => run(sb.from("menu_items").delete().eq("id", it.id))} />)}
        </div>
      )}
      <form onSubmit={add} className="card row">
        <input placeholder="Item name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} style={{ flex: "2 1 180px" }} />
        <input placeholder="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} style={{ flex: "1 1 120px" }} />
        <input placeholder="Price ₹" inputMode="numeric" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} style={{ flex: "1 1 90px" }} />
        <button className="btn-red" style={{ flex: "1 1 110px" }}>Add item</button>
      </form>
    </div>
  );
}
