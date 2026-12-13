"use client";
import { useEffect, useRef } from "react";

// Bottom sheet used for the cart preview and drink customisation.
export default function Sheet({ title, onClose, busy = false, closeLabel = "Close", children }) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current?.focus();
    const esc = (e) => e.key === "Escape" && !busy && onClose();
    window.addEventListener("keydown", esc);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", esc); document.body.style.overflow = prev; };
  }, [busy, onClose]);

  return (
    <div className="sheet-backdrop" onClick={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}>
        <div className="row" style={{ justifyContent: "space-between", marginBottom: 10 }}>
          <h2 style={{ fontSize: 22 }}>{title}</h2>
          <button className="btn-soft" onClick={onClose} disabled={busy} aria-label={closeLabel} style={{ width: 44, padding: 0, fontSize: 20 }}>×</button>
        </div>
        {children}
      </div>
    </div>
  );
}
