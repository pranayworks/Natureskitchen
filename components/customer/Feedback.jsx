"use client";
import { useState } from "react";

// 👍 / 👎 after the order. A 👍 invites a Google review; a 👎 asks what went wrong.
export default function Feedback({ orderId, code, reviewUrl, t }) {
  const [step, setStep] = useState("ask"); // ask | down | done-up | done
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const send = async (rating, text = "") => {
    setBusy(true);
    await fetch(`/api/orders/${orderId}/feedback`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, rating, note: text }),
    }).catch(() => {});
    setBusy(false);
    setStep(rating === "up" ? "done-up" : "done");
  };

  const big = { fontSize: 30, width: 72, minHeight: 60, background: "var(--soft)", border: "1px solid var(--line)" };
  return (
    <div className="card" style={{ marginTop: 14, textAlign: "center" }}>
      {step === "ask" && (
        <>
          <p style={{ margin: "0 0 10px", fontWeight: 700 }}>{t.rateQ}</p>
          <div className="row" style={{ justifyContent: "center" }}>
            <button style={big} onClick={() => send("up")} disabled={busy} aria-label={t.good}>👍</button>
            <button style={big} onClick={() => setStep("down")} disabled={busy} aria-label={t.notGood}>👎</button>
          </div>
        </>
      )}
      {step === "down" && (
        <form onSubmit={(e) => { e.preventDefault(); send("down", note); }} style={{ display: "grid", gap: 8 }}>
          <label style={{ fontWeight: 700 }}>{t.whatWrong}
            <textarea value={note} onChange={(e) => setNote(e.target.value.slice(0, 200))} rows={3}
              style={{ width: "100%", marginTop: 6, borderRadius: 10, border: "1px solid var(--line)", padding: 10, font: "inherit", background: "var(--card)", color: "var(--ink)" }} />
          </label>
          <button className="btn-red" disabled={busy}>{t.send}</button>
        </form>
      )}
      {step === "done-up" && (
        <>
          <p style={{ margin: "0 0 10px", fontWeight: 700 }}>{reviewUrl ? t.reviewAsk : t.thanks}</p>
          {reviewUrl && <a href={reviewUrl} target="_blank" rel="noreferrer" className="btn btn-tur" style={{ width: "100%" }}>{t.reviewBtn}</a>}
        </>
      )}
      {step === "done" && <p style={{ margin: 0, fontWeight: 700 }}>{t.thanks}</p>}
    </div>
  );
}
