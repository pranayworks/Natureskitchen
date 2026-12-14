"use client";
export default function PrintBar({ name }) {
  return (
    <div className="no-print" style={{ display: "flex", gap: 10, alignItems: "center", justifyContent: "center", flexWrap: "wrap", padding: "14px 16px" }}>
      <strong style={{ marginRight: 6 }}>Counter poster · {name}</strong>
      <button className="btn btn-red" onClick={() => window.print()}>🖨️ Print (A4)</button>
      <span className="muted" style={{ fontSize: 14 }}>Tip: print in colour on A4, or save as PDF and print at a shop. Stick it at eye level.</span>
    </div>
  );
}
