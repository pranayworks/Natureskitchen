"use client";
import { useState } from "react";
import DietMark from "@/components/customer/DietMark";
import MenuPhoto from "@/components/owner/MenuPhoto";

const DIETS = [["", "Not set"], ["veg", "Veg"], ["nonveg", "Non-veg"], ["egg", "Egg"]];

// One menu item in the shop's menu editor, with an Edit mode for name, category and price.
export default function MenuRow({ item, shopId, stock = false, onSave, onDelete, onChanged }) {
  const [editing, setEditing] = useState(false);
  const blank = () => ({ name: item.name, category: item.category, price: String(item.price), diet: item.diet || "", description: item.description || "", spice: !!item.spice, stock: item.stock ?? "" });
  const [form, setForm] = useState(blank);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const check = { width: 22, minHeight: 22 };

  const startEdit = () => {
    setForm(blank());
    setEditing(true);
  };
  const save = async (e) => {
    e.preventDefault();
    const name = form.name.trim();
    if (!name) return;
    const patch = { name, category: form.category.trim() || "Other", price: Math.max(0, parseInt(form.price, 10) || 0) };
    if ("diet" in item) Object.assign(patch, { diet: form.diet || null, description: form.description.trim().slice(0, 140), spice: form.spice });
    if (stock && "stock" in item) patch.stock = form.stock === "" ? null : Math.max(0, parseInt(form.stock, 10) || 0);
    if (patch.stock > 0 && !item.available) patch.available = true; // restocked
    await onSave(patch);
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
        {"diet" in item && (
          <>
            <label style={{ flex: "1 1 120px", fontSize: 13 }}>Veg / non-veg
              <select value={form.diet} onChange={(e) => setForm({ ...form, diet: e.target.value })} style={{ width: "100%" }}>
                {DIETS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
            <label style={{ flex: "3 1 260px", fontSize: 13 }}>Short description (optional)
              <input value={form.description} maxLength={140} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="e.g. Hyderabadi dum biryani with raita" style={{ width: "100%" }} />
            </label>
            <label className="row" style={{ gap: 6, fontSize: 14, alignSelf: "flex-end" }}>
              <input type="checkbox" checked={form.spice} onChange={(e) => setForm({ ...form, spice: e.target.checked })} style={{ width: 20, minHeight: 20 }} /> Ask spice level
            </label>
          </>
        )}
        {stock && "stock" in item && (
          <label style={{ flex: "0 1 130px", fontSize: 13 }}>Stock left today
            <input value={form.stock} inputMode="numeric" placeholder="No limit" onChange={(e) => setForm({ ...form, stock: e.target.value.replace(/\D/g, "") })} style={{ width: "100%" }} />
          </label>
        )}
        <div className="row" style={{ alignSelf: "flex-end", gap: 8 }}>
          <button type="button" className="btn-soft" onClick={() => setEditing(false)}>Cancel</button>
          <button className="btn-ok">Save</button>
        </div>
      </form>
    );
  }

  return (
    <div className="row" style={{ padding: 12, borderBottom: "1px solid var(--line)" }}>
      {"photo_url" in item && <MenuPhoto shopId={shopId} item={item} onChanged={onChanged} />}
      <div style={{ flex: "1 1 160px" }}>
        <div style={{ fontWeight: 700, display: "flex", alignItems: "center", gap: 8 }}><DietMark diet={item.diet} />{item.name}</div>
        <div className="muted" style={{ fontSize: 13 }}>
          {item.category} · ₹{item.price}{item.spice ? " · asks spice level" : ""}
          {stock && item.stock !== null && item.stock !== undefined ? <strong style={{ color: item.stock <= 5 ? "#b45309" : "inherit" }}> · {item.stock} left</strong> : ""}
        </div>
        {item.description && <div className="muted" style={{ fontSize: 13 }}>{item.description}</div>}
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
