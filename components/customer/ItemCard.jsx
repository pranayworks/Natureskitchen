import { rupees } from "@/lib/format";
import DietMark from "@/components/customer/DietMark";

const icon = (item) => {
  const s = `${item.enCat ?? item.category} ${item.en ?? item.name}`.toLowerCase(); // English names decide the icon
  if (s.includes("coffee")) return "☕";
  if (s.includes("tea") || s.includes("chai")) return "🍵";
  if (s.includes("milk") || s.includes("juice") || s.includes("water") || s.includes("beverage")) return "🥤";
  if (s.includes("cigar")) return "🚬";
  return "🍪";
};

// One menu item. Once in the cart it shows − qty +. For drinks, + opens the
// customisation sheet; − removes the most recently added cup.
export default function ItemCard({ item, qty, popular, t, onAdd, onMinus }) {
  const counter = item.counter_only || !(item.price > 0); // free or counter-only items are bought at the counter
  return (
    <div className="card row" style={{ justifyContent: "space-between", flexWrap: "nowrap" }}>
      <div className="row" style={{ gap: 12, flexWrap: "nowrap" }}>
        <span aria-hidden="true" style={{ fontSize: 30 }}>{icon(item)}</span>
        <div>
          {popular && <span className="badge">★ {t.popular}</span>}
          <div className="item-title"><DietMark diet={item.diet} label={t.diet?.[item.diet]} /><span>{item.name}</span></div>
          {item.description && <div className="item-desc">{item.description}</div>}
          {!counter && <div style={{ fontWeight: 800 }}>{rupees(item.price)}{item.spice && <span className="item-spice" title={t.spiceLevel}> 🌶</span>}</div>}
          {item.stock !== null && item.stock !== undefined && item.stock <= 5 && <div className="item-left">{t.onlyLeft(item.stock)}</div>}
        </div>
      </div>
      {counter ? (
        <span className="btn-soft" style={{ padding: "8px 12px", borderRadius: 10, fontWeight: 600, fontSize: 14, textAlign: "center" }}>{t.counter}</span>
      ) : qty ? (
        <div className="row" style={{ gap: 8, flexWrap: "nowrap" }}>
          <button className="btn-soft" style={{ width: 44, padding: 0, fontSize: 22 }} onClick={onMinus} aria-label={t.oneLess(item.name)}>−</button>
          <span key={qty} className="bump" style={{ minWidth: 22, textAlign: "center", fontWeight: 800, fontSize: 18 }}>{qty}</span>
          <button className="btn-soft" style={{ width: 44, padding: 0, fontSize: 22 }} onClick={onAdd} aria-label={t.oneMore(item.name)}>+</button>
        </div>
      ) : (
        <button className="btn-red" style={{ padding: "0 18px", flex: "none" }} onClick={onAdd}>{t.add}</button>
      )}
    </div>
  );
}
