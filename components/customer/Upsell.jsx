import { rupees } from "@/lib/format";

// "Add a biscuit for ₹10?" card shown in the cart before paying.
export default function Upsell({ item, t, onAdd, disabled }) {
  if (!item) return null;
  return (
    <div className="row" style={{ justifyContent: "space-between", flexWrap: "nowrap", background: "var(--soft)", border: "1px dashed var(--tur)", borderRadius: 14, padding: "10px 12px", margin: "12px 0 4px" }}>
      <span style={{ fontWeight: 700 }}>✨ {t.upsell(item.name, rupees(item.price))}</span>
      <button className="btn-tur" style={{ flex: "none" }} onClick={onAdd} disabled={disabled}>+ {t.add}</button>
    </div>
  );
}
