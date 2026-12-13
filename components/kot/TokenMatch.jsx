"use client";
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabaseBrowser";

export async function handOver(shopId, token) {
  const { data, error } = await supabaseBrowser().rpc("hand_over", { p_shop_id: shopId, p_token: token });
  if (error) return { ok: false, message: error.message };
  return data;
}

export default function TokenMatch({ shopId, onDone }) {
  const [value, setValue] = useState("");
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const token = parseInt(value, 10);
    if (!token) return;
    setBusy(true);
    const r = await handOver(shopId, token);
    const summary = r.ok && r.items ? " " + r.items.map((i) => `${i.qty} × ${i.name}`).join(", ") : "";
    setResult({ ...r, message: r.message + summary });
    setBusy(false);
    setValue("");
    onDone();
  };

  return (
    <form onSubmit={submit} className="card" style={{ marginBottom: 16 }}>
      <div className="row">
        <div style={{ marginRight: "auto" }}>
          <div style={{ fontWeight: 800, fontSize: 18 }}>Match customer token</div>
          <div className="muted te" style={{ fontSize: 14 }}>కస్టమర్ టోకెన్ నంబర్ టైప్ చేయండి</div>
        </div>
        <input value={value} onChange={(e) => setValue(e.target.value.replace(/\D/g, ""))} inputMode="numeric" placeholder="Token"
          aria-label="Customer token number" style={{ width: 130, minHeight: 50, fontSize: 24, fontWeight: 800 }} />
        <button className="btn-red" disabled={busy || !value} style={{ minHeight: 50 }}>Match &amp; hand over</button>
      </div>
      {result && <p role="status" className={result.ok ? "okmsg" : "err"} style={{ marginBottom: 0 }}>{result.message}</p>}
    </form>
  );
}
