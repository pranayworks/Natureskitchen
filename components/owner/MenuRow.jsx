"use client";
import { useState } from "react";

// One menu item in the shop's menu editor, with an Edit mode for name, category and price.
export default function MenuRow({ item, onSave, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: item.name, category: item.category, price: String(item.price) });
  const [confirmDelete, setConfirmDelete] = useState(false);
  const check = { width: 22, minHeight: 22 };

  const startEdit = () => {
    setForm({ name: item.name, category: item.category, price: String(item.price) });
    setEditing(true);
  };
  const save = async (e) => {
    e.preventDefault();
    const name = form.name.trim();
    if (!name) return;
    await onSave({ name, category: form.category.trim() || "Other", price: Math.max(0, parseInt(form.price, 10) || 0) });
    setEditing(false);
  };

  if (editing) {
    return (
      <form onSubmit={save} className="row" style={{ padding: 12, borderBottom: "1px solid var(--line)", background: "var(--soft)" }}>
        <label style={{ flex: "2 1 180px", fontSize: 13 }}>Name
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required maxLength={80} style={{ width: "100%" }} autoFocus />
        </label>
        <label style={{ flex: "1 1 120px", fontSize: 13 }}>Category
          <input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} maxLength={40} style={{ width: "100%" }} />
        </label>
        <label style={{ flex: "0 1 100px", fontSize: 13 }}>Price ₹
          <input value={form.price} inputMode="numeric" onChange={(e) => setForm({ ...form, price: e.target.value.replace(/\D/g, "") })} style={{ width: "100%" }} />
        </label>
        <div className="row" style={{ alignSelf: "flex-end", gap: 8 }}>
          <button type="button" className="btn-soft" onClick={() => setEditing(false)}>Cancel</button>
          <button className="btn-ok">Save</button>
        </div>
      </form>
    );
  }

  return (
    <div className="row" style={{ padding: 12, borderBottom: "1px solid var(--line)" }}>
      <div style={{ flex: "1 1 160px" }}>
        <div style={{ fontWeight: 700 }}>{item.name}</div>
        <div className="muted" style={{ fontSize: 13 }}>{item.category} · ₹{item.price}</div>
      </div>
      <button type="button" className={`stock-chip${item.available ? "" : " out"}`} aria-pressed={!item.available}
        onClick={() => onSave({ available: !item.available })} title="Tap to switch">
        {item.available ? "✓ Available" : "🚫 Sold out"}
      </button>
      <label className="row" style={{ gap: 6, fontSize: 14 }}>
        <input type="checkbox" checked={item.counter_only} onChange={(e) => onSave({ counter_only: e.target.checked })} style={check} /> Counter only
      </label>
      <button className="btn-soft" onClick={startEdit} aria-label={`Edit ${item.name}`}>✏️ Edit</button>
      {confirmDelete ? (
        <span className="row" style={{ gap: 6 }}>
          <button className="btn-red" onClick={onDelete}>Delete?</button>
          <button className="btn-soft" onClick={() => setConfirmDelete(false)}>No</button>
        </span>
      ) : (
        <button className="btn-soft" onClick={() => setConfirmDelete(true)} aria-label={`Delete ${item.name}`}>🗑</button>
      )}
    </div>
  );
}
