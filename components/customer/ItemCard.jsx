import { rupees } from "@/lib/format";

export default function ItemCard({ item, qty, onChange }) {
  return (
    <div className="card row" style={{ justifyContent: "space-between" }}>
      <div>
        <div className="muted" style={{ fontSize: 13 }}>{item.category}</div>
        <div style={{ fontWeight: 800, fontSize: 18 }}>{item.name}</div>
        {!item.counter_only && <div style={{ fontWeight: 800 }}>{rupees(item.price)}</div>}
      </div>
      {item.counter_only ? (
        <span className="btn-soft" style={{ padding: "8px 12px", borderRadius: 10, fontWeight: 600, fontSize: 14 }}>Buy at counter</span>
      ) : qty ? (
        <div className="row" style={{ gap: 8 }}>
          <button className="btn-soft" style={{ width: 44, padding: 0, fontSize: 22 }} onClick={() => onChange(item.id, -1)} aria-label={`One less ${item.name}`}>−</button>
          <span style={{ minWidth: 22, textAlign: "center", fontWeight: 800, fontSize: 18 }}>{qty}</span>
          <button className="btn-soft" style={{ width: 44, padding: 0, fontSize: 22 }} onClick={() => onChange(item.id, 1)} aria-label={`One more ${item.name}`}>+</button>
        </div>
      ) : (
        <button className="btn-red" style={{ padding: "0 22px" }} onClick={() => onChange(item.id, 1)}>Add</button>
      )}
    </div>
  );
}
