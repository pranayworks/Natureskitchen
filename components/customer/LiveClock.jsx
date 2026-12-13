"use client";
import { useEffect, useState } from "react";

// A ticking clock with seconds and a pulsing dot. A screenshot freezes it, so
// staff can tell a real, live token screen from a photo of someone else's.
export default function LiveClock({ label, locale = "en-IN", ariaLabel = "Live time" }) {
  const [now, setNow] = useState(null);
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  if (!now) return null;
  const time = now.toLocaleTimeString(locale, { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const date = now.toLocaleDateString(locale, { timeZone: "Asia/Kolkata", day: "numeric", month: "short" });
  return (
    <div className="live" aria-label={ariaLabel}>
      <span className="live-dot" aria-hidden="true" />
      <strong>{label}</strong>
      <span style={{ fontVariantNumeric: "tabular-nums" }}>{date} · {time}</span>
    </div>
  );
}
