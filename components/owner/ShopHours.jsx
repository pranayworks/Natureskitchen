"use client";
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabaseBrowser";
import { hoursText } from "@/lib/hours";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const hhmm = (t) => (t ? t.slice(0, 5) : "");

// Shop hours: QR orders work only while the shop is open. Customers see "Closed, opens at…".
export default function ShopHours({ shop, onChange }) {
  const [open, setOpen] = useState(hhmm(shop.opens_at) || "06:00");
  const [close, setClose] = useState(hhmm(shop.closes_at) || "22:00");
  const [days, setDays] = useState(shop.closed_days || []);
  const [allDay, setAllDay] = useState(!shop.opens_at);
  const [msg, setMsg] = useState("");

  const save = async (e) => {
    e.preventDefault();
    const patch = allDay ? { opens_at: null, closes_at: null, closed_days: days } : { opens_at: open, closes_at: close, closed_days: days };
    const { error } = await supabaseBrowser().from("shops").update(patch).eq("id", shop.id);
    setMsg(error ? error.message : `Saved: ${hoursText(patch)}`);
    if (!error) onChange();
  };
  const toggleDay = (d) => setDays((x) => (x.includes(d) ? x.filter((y) => y !== d) : [...x, d].sort()));

  return (
    <form onSubmit={save} className="card" style={{ display: "grid", gap: 10 }}>
      <strong>🕕 Shop hours</strong>
      <span className="muted" style={{ fontSize: 14 }}>Outside these hours customers see &quot;We&apos;re closed, opens at 6:00 am&quot; and can&apos;t order. Now: {hoursText(shop)}</span>
      <label className="row" style={{ gap: 8 }}>
        <input type="checkbox" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} style={{ width: 22, minHeight: 22 }} /> Open all day
      </label>
      {!allDay && (
        <div className="row">
          <label className="row" style={{ gap: 6 }}>Opens <input type="time" value={open} onChange={(e) => setOpen(e.target.value)} required /></label>
          <label className="row" style={{ gap: 6 }}>Closes <input type="time" value={close} onChange={(e) => setClose(e.target.value)} required /></label>
        </div>
      )}
      <div>
        <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>Weekly holiday (tap to mark closed)</div>
        <div className="row" style={{ gap: 6 }}>
          {DAYS.map((d, i) => (
            <button type="button" key={d} className="note-chip" aria-pressed={days.includes(i)} onClick={() => toggleDay(i)}>{d}</button>
          ))}
        </div>
      </div>
      <button className="btn-red" style={{ justifySelf: "start" }}>Save hours</button>
      {msg && <p role="status" className={msg.startsWith("Saved") ? "okmsg" : "err"} style={{ margin: 0 }}>{msg}</p>}
    </form>
  );
}
