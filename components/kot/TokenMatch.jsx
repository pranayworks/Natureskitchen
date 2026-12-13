"use client";
import { useRef, useState } from "react";
import { supabaseBrowser } from "@/lib/supabaseBrowser";

export async function handOver(shopId, token, pin) {
  const { data, error } = await supabaseBrowser().rpc("hand_over", { p_shop_id: shopId, p_token: token, p_pin: pin || null });
  if (error) return { ok: false, message: error.message };
  return data;
}

// Counter check: the customer says their token and the 4-digit PIN shown on their phone.
export default function TokenMatch({ shopId, onDone }) {
  const [token, setToken] = useState("");
  const [pin, setPin] = useState("");
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const tokenRef = useRef(null);

  const submit = async (e) => {
    e.preventDefault();
    const t = parseInt(token, 10);
    if (!t || pin.length !== 4) return;
    setBusy(true);
    const r = await handOver(shopId, t, pin);
    const summary = r.ok && r.items ? " " + r.items.map((i) => `${i.qty} × ${i.name}${i.notes?.length ? ` (${i.notes.join(", ")})` : ""}`).join(", ") : "";
    setResult({ ...r, message: r.message + summary });
    setBusy(false);
    setToken("");
    setPin("");
    tokenRef.current?.focus();
    onDone();
  };

  const box = { minHeight: 50, fontSize: 24, fontWeight: 800 };
  return (
    <form onSubmit={submit} className="card" style={{ marginBottom: 16 }}>
      <div className="row">
        <div style={{ marginRight: "auto" }}>
          <div style={{ fontWeight: 800, fontSize: 18 }}>Match token + PIN</div>
          <div className="muted te" style={{ fontSize: 14 }}>టోకెన్ నంబర్ మరియు పిన్ టైప్ చేయండి</div>
        </div>
        <input ref={tokenRef} value={token} onChange={(e) => setToken(e.target.value.replace(/\D/g, "").slice(0, 5))} inputMode="numeric"
          placeholder="Token" aria-label="Customer token number" style={{ ...box, width: 110 }} />
        <input value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))} inputMode="numeric"
          placeholder="PIN" aria-label="Customer 4-digit PIN" style={{ ...box, width: 110, letterSpacing: 4 }} />
        <button className="btn-red" disabled={busy || !token || pin.length !== 4} style={{ minHeight: 50 }}>Match &amp; hand over</button>
      </div>
      {result && <p role="status" className={result.ok ? "okmsg" : "err"} style={{ marginBottom: 0 }}>{result.message}</p>}
      <p className="muted" style={{ fontSize: 13, marginBottom: 0 }}>
        Check the customer&apos;s phone shows the <strong>live clock ticking</strong>. A frozen screen means a screenshot.
      </p>
    </form>
  );
}
