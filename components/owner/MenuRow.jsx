"use client";
import { useState } from "react";

export default function MenuRow({ item, onSave, onDelete }) {
  const [price, setPrice] = useState(String(item.price));
  const savePrice = () => {
    const p = Math.max(0, parseInt(price, 10) || 0);
    if (p !== item.price) onSave({ price: p });
  };
  const check = { width: 22, minHeight: 22 };
  return (
    <div className="row" style={{ padding: 12, borderBottom: "1px solid var(--line)" }}>
      <div style={{ flex: "1 1 160px" }}>
        <div style={{ fontWeight: 700 }}>{item.name}</div>
        <div className="muted" style={{ fontSize: 13 }}>{item.category}</div>
      </div>
      <label className="row" style={{ gap: 4 }}>
        ₹<input value={price} inputMode="numeric" onChange={(e) => setPrice(e.target.value)} onBlur={savePrice}
          aria-label={`Price of ${item.name}`} style={{ width: 80 }} />
      </label>
      <label className="row" style={{ gap: 6, fontSize: 14 }}>
        <input type="checkbox" checked={item.available} onChange={(e) => onSave({ available: e.target.checked })} style={check} /> In stock
      </label>
      <label className="row" style={{ gap: 6, fontSize: 14 }}>
        <input type="checkbox" checked={item.counter_only} onChange={(e) => onSave({ counter_only: e.target.checked })} style={check} /> Counter only
      </label>
      <button className="btn-soft" onClick={onDelete} aria-label={`Delete ${item.name}`}>Delete</button>
    </div>
  );
}
