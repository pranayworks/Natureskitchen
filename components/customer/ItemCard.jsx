import { rupees } from "@/lib/format";
import { hasOptions } from "@/lib/options";

const icon = (item) => {
  const s = `${item.category} ${item.name}`.toLowerCase();
  if (s.includes("coffee")) return "☕";
  if (s.includes("tea") || s.includes("chai")) return "🍵";
  if (s.includes("milk") || s.includes("juice") || s.includes("water") || s.includes("beverage")) return "🥤";
  if (s.includes("cigar")) return "🚬";
  return "🍪";
};

// One menu item. Drinks open the customisation sheet; other items add straight away.
export default function ItemCard({ item, qty, popular, t, onAdd, onMinus }) {
  const custom = hasOptions(item.category, item.name);
  const counter = item.counter_only || !(item.price > 0); // free or counter-only items are bought at the counter
  return (
    <div className="card row" style={{ justifyContent: "space-between", flexWrap: "nowrap" }}>
      <div className="row" style={{ gap: 12, flexWrap: "nowrap" }}>
        <span aria-hidden="true" style={{ fontSize: 30 }}>{icon(item)}</span>
        <div>
          {popular && <span className="badge">★ {t.popular}</span>}
          <div style={{ fontWeight: 800, fontSize: 18 }}>{item.name}</div>
          {!counter && <div style={{ fontWeight: 800 }}>{rupees(item.price)}</div>}
        </div>
      </div>
      {counter ? (
        <span className="btn-soft" style={{ padding: "8px 12px", borderRadius: 10, fontWeight: 600, fontSize: 14, textAlign: "center" }}>{t.counter}</span>
      ) : qty && !custom ? (
        <div className="row" style={{ gap: 8, flexWrap: "nowrap" }}>
          <button className="btn-soft" style={{ width: 44, padding: 0, fontSize: 22 }} onClick={onMinus} aria-label={`One less ${item.name}`}>−</button>
          <span key={qty} className="bump" style={{ minWidth: 22, textAlign: "center", fontWeight: 800, fontSize: 18 }}>{qty}</span>
          <button className="btn-soft" style={{ width: 44, padding: 0, fontSize: 22 }} onClick={onAdd} aria-label={`One more ${item.name}`}>+</button>
        </div>
      ) : (
        <button className="btn-red" style={{ padding: "0 18px", flex: "none" }} onClick={onAdd}>
          {qty ? <span key={qty} className="bump">{qty} · +</span> : t.add}
        </button>
      )}
    </div>
  );
}
