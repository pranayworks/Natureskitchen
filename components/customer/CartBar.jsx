import { rupees } from "@/lib/format";

export default function CartBar({ count, total, t, onOpen }) {
  if (!count) return null;
  return (
    <div style={{ position: "fixed", left: 0, right: 0, bottom: 0, background: "var(--ink)", color: "var(--bg)", padding: "12px 16px calc(12px + env(safe-area-inset-bottom))", zIndex: 5 }}>
      <div className="wrap row" style={{ maxWidth: 760, justifyContent: "space-between", padding: 0 }}>
        <span key={count} className="bump" style={{ fontWeight: 600 }}>🛒 {t.items(count)} · {rupees(total)}</span>
        <button className="btn-tur" style={{ fontSize: 17, minHeight: 48 }} onClick={onOpen}>{t.viewCart} →</button>
      </div>
    </div>
  );
}
