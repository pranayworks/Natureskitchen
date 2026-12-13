import { rupees } from "@/lib/format";

export default function CartBar({ lines, onPay }) {
  const count = lines.reduce((s, l) => s + l.qty, 0);
  if (!count) return null;
  const total = lines.reduce((s, l) => s + l.qty * l.item.price, 0);
  return (
    <div style={{ position: "fixed", left: 0, right: 0, bottom: 0, background: "var(--ink)", color: "var(--bg)", padding: "12px 16px calc(12px + env(safe-area-inset-bottom))" }}>
      <div className="wrap row" style={{ maxWidth: 760, justifyContent: "space-between", padding: 0 }}>
        <span style={{ fontWeight: 600 }}>{count} item{count > 1 ? "s" : ""} · {rupees(total)}</span>
        <button className="btn-tur" style={{ fontSize: 17, minHeight: 48 }} onClick={onPay}>Pay {rupees(total)}</button>
      </div>
    </div>
  );
}
