export default function LangToggle({ lang, setLang }) {
  const opt = (code, label) => (
    <button
      type="button"
      onClick={() => setLang(code)}
      aria-pressed={lang === code}
      style={{
        minHeight: 36, padding: "0 12px", borderRadius: 999, fontSize: 14,
        background: lang === code ? "#fff" : "transparent", color: lang === code ? "var(--red)" : "#fff",
        border: "1px solid rgb(255 255 255 / .6)",
      }}
    >
      {label}
    </button>
  );
  return (
    <div role="group" aria-label="Language" style={{ display: "flex", gap: 6 }}>
      {opt("en", "English")}
      {opt("te", "తెలుగు")}
    </div>
  );
}
