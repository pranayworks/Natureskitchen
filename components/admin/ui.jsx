"use client";
// Small shared building blocks for the team console.
import { useEffect } from "react";

export function Stat({ icon: Icon, label, value, hint, tone }) {
  return (
    <div className={`ad-stat${tone ? ` tone-${tone}` : ""}`}>
      <div className="ad-stat-head">{Icon && <span className="ad-stat-icon"><Icon size={18} strokeWidth={1.8} /></span>}<span>{label}</span></div>
      <div className="ad-stat-value">{value}</div>
      {hint && <div className="ad-stat-hint">{hint}</div>}
    </div>
  );
}

export function Badge({ tone = "gray", children }) {
  return <span className={`ad-badge tone-${tone}`}>{children}</span>;
}

export function Panel({ title, icon: Icon, actions, children, className = "" }) {
  return (
    <section className={`ad-panel ${className}`}>
      {(title || actions) && (
        <div className="ad-panel-head">
          <h2>{Icon && <Icon size={17} strokeWidth={1.8} />} {title}</h2>
          <div className="ad-panel-actions">{actions}</div>
        </div>
      )}
      <div className="ad-panel-body">{children}</div>
    </section>
  );
}

export function Empty({ icon: Icon, title, children }) {
  return (
    <div className="ad-empty">
      {Icon && <Icon size={28} strokeWidth={1.5} />}
      <strong>{title}</strong>
      {children && <p>{children}</p>}
    </div>
  );
}

export function Progress({ value, max }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return <div className="ad-progress" role="progressbar" aria-valuenow={value} aria-valuemax={max}><span style={{ width: `${pct}%` }} /></div>;
}

// A message that pops up at the bottom of the screen after Save, wherever you have scrolled to.
export function Toast({ msg, onClose }) {
  useEffect(() => {
    if (!msg) return undefined;
    const id = setTimeout(onClose, msg.tone === "error" ? 12000 : 6000);
    return () => clearTimeout(id);
  }, [msg, onClose]);
  if (!msg) return null;
  return (
    <div className={`ad-toast tone-${msg.tone}`} role={msg.tone === "error" ? "alert" : "status"}>
      <span>{msg.tone === "error" ? "⚠️ " : msg.tone === "ok" ? "✅ " : ""}{msg.text}</span>
      <button type="button" onClick={onClose} aria-label="Close message">✕</button>
    </div>
  );
}

export function Notice({ tone = "info", children }) {
  return <div className={`ad-notice tone-${tone}`} role="status">{children}</div>;
}
