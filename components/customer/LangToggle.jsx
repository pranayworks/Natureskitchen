import { LANGS } from "@/lib/i18n";

// Language dropdown on the customer pages: English, Telugu, Hindi.
export default function LangToggle({ lang, setLang, label = "Language" }) {
  return (
    <label className="lang-select">
      <span aria-hidden="true">🌐</span>
      <select value={lang} onChange={(e) => setLang(e.target.value)} aria-label={label}>
        {LANGS.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
      </select>
    </label>
  );
}
