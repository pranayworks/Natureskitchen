"use client";
import { useState } from "react";
import Sheet from "@/components/customer/Sheet";

const ICON = { waiter: "🙋", water: "💧", bill: "🧾" };

// Shown when the menu was opened from a table's QR: the table number and a "Call waiter" button.
export default function TableBar({ shopId, table, t }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null); // { ok, text }

  const call = async (reason) => {
    setBusy(true);
    try {
      const r = await fetch(`/api/shops/${shopId}/waiter`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ table, reason }),
      });
      setMsg(r.ok ? { ok: true, text: t.called(table) } : { ok: false, text: t.callFailed });
    } catch {
      setMsg({ ok: false, text: t.callFailed });
    }
    setBusy(false);
    setOpen(false);
    setTimeout(() => setMsg(null), 8000);
  };

  return (
    <div className="table-bar">
      <div className="wrap">
        <div>
          <strong>🍽️ {t.table(table)}</strong>
          <div className="muted" style={{ fontSize: 14 }}>{msg ? <span className={msg.ok ? "okmsg" : "err"} role="status">{msg.text}</span> : t.tableServe}</div>
        </div>
        <button type="button" className="btn-call" onClick={() => setOpen(true)}>🙋 {t.callWaiter}</button>
      </div>
      {open && (
        <Sheet title={t.callWhat} onClose={() => setOpen(false)} busy={busy} closeLabel={t.close}>
          <div className="call-reasons">
            {["waiter", "water", "bill"].map((r) => (
              <button key={r} type="button" disabled={busy} onClick={() => call(r)}><span aria-hidden="true">{ICON[r]}</span>{t.reasons[r]}</button>
            ))}
          </div>
        </Sheet>
      )}
    </div>
  );
}
