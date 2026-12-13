"use client";
import { useState } from "react";
import { rupees } from "@/lib/format";

// "How much khata are you losing?" An estimate from the owner's own numbers.
const fields = [
  ["perDay", "Orders on khata (credit) per day", 1, 60, 1, ""],
  ["avg", "Average khata bill", 10, 300, 5, "₹"],
  ["lostPct", "Khata that is never paid back", 5, 100, 5, "%"],
  ["days", "Days open per month", 15, 31, 1, ""],
];

export default function LossCalculator() {
  const [v, setV] = useState({ perDay: 10, avg: 40, lostPct: 20, days: 30 });
  const monthly = Math.round(v.perDay * v.avg * (v.lostPct / 100) * v.days);
  const pending = Math.round(v.perDay * v.avg * v.days * (1 - v.lostPct / 100));

  return (
    <section className="mk-sec mk-alt" id="calculator">
      <div className="wrap">
        <h2>How much khata are you losing?</h2>
        <p className="sub">Move the sliders to match your shop. This is only an estimate from your own numbers.</p>
        <div className="mk-calc">
          <div className="card" style={{ display: "grid", gap: 16 }}>
            {fields.map(([key, label, min, max, step, unit]) => (
              <label key={key}>
                <span className="row" style={{ justifyContent: "space-between" }}>
                  <span>{label}</span>
                  <strong>{unit === "₹" ? rupees(v[key]) : `${v[key]}${unit}`}</strong>
                </span>
                <input type="range" min={min} max={max} step={step} value={v[key]}
                  onChange={(e) => setV({ ...v, [key]: Number(e.target.value) })} />
              </label>
            ))}
          </div>
          <div className="mk-loss" role="status" aria-live="polite">
            <div>You may be losing about</div>
            <div className="big">{rupees(monthly)}</div>
            <div>every month, or <strong>{rupees(monthly * 12)}</strong> a year, in khata that never comes back.</div>
            <div style={{ opacity: 0.85, fontSize: 14, marginTop: 8 }}>
              Plus about {rupees(pending)} a month sitting in khata that you have to chase. With pay-first tokens, that money is in your bank the moment the order is placed.
            </div>
            <a href="#demo" className="btn btn-tur" style={{ marginTop: 12, justifySelf: "start" }}>Stop the loss · Book a demo</a>
          </div>
        </div>
      </div>
    </section>
  );
}
