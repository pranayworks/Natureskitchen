"use client";

import { use, useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Logo from "@/components/brand/Logo";
import { openAutopayCheckout } from "@/lib/cashfreeCheckout";
import PaytokenLoader from "@/components/brand/PaytokenLoader";

const rupees = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;
const niceDate = (d) => (d ? new Date(`${d}T00:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "");

// The shop owner opens this from the WhatsApp link the Paytoken team sends, and approves AutoPay once.
function AutopayInner({ shopId }) {
  const q = useSearchParams();
  const key = q.get("k") || "";
  const back = q.get("done") === "1";
  const [info, setInfo] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!key) { setErr("This AutoPay link isn't complete. Ask Paytoken for a new one."); return; }
    const req = back
      ? fetch(`/api/autopay/${shopId}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ k: key }) })
      : fetch(`/api/autopay/${shopId}?k=${encodeURIComponent(key)}`, { cache: "no-store" });
    req.then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "Could not load"); setInfo(j); })
      .catch((e) => setErr(e.message));
  }, [shopId, key, back]);

  const approve = async () => {
    setBusy(true); setErr("");
    try {
      const r = await openAutopayCheckout({ sessionId: info.sessionId, env: info.env });
      if (r?.error) throw new Error(r.error.message || "Could not open AutoPay");
    } catch (e) { setErr(e.message); setBusy(false); }
  };

  const per = info?.cycle === "yearly" ? "year" : "month";
  const on = info && ["ACTIVE", "BANK_APPROVAL_PENDING"].includes(info.status);
  return (
    <main className="wrap" style={{ maxWidth: 520, padding: "28px 16px 60px" }}>
      <div style={{ display: "flex", justifyContent: "center", marginBottom: 22 }}><Logo variant="onLight" height={40} /></div>
      <div className="card" style={{ padding: 24, textAlign: "center" }}>
        {err && <p className="err" role="alert">{err}</p>}
        {!info && !err && <p className="muted">Loading…</p>}
        {info && (
          <>
            <h1 style={{ fontSize: 26, marginBottom: 6 }}>{on ? "✅ AutoPay is on" : "Set up AutoPay"}</h1>
            <p style={{ margin: "0 0 18px", fontWeight: 700 }}>{info.shopName}</p>
            <div style={{ background: "#fff8ef", border: "1px solid #f0dcc9", borderRadius: 16, padding: 16, marginBottom: 18 }}>
              <div style={{ fontSize: 34, fontWeight: 800, color: "#cc1f3c" }}>{rupees(info.amount)}<span style={{ fontSize: 16, color: "#6b5a50" }}> / {per}</span></div>
              <div className="muted" style={{ marginTop: 4 }}>{info.planName}</div>
              {info.firstCharge && <div style={{ marginTop: 8 }}>{on ? "Next payment" : "First payment"}: <strong>{niceDate(info.firstCharge)}</strong></div>}
            </div>
            {on ? (
              <p>Your Paytoken plan will renew by itself every {per}. Your bank sends an SMS a day before each payment. You can pause or cancel any time in your UPI app (AutoPay / Mandates).</p>
            ) : info.sessionId ? (
              <>
                <ul style={{ textAlign: "left", lineHeight: 1.6, paddingLeft: 20, margin: "0 0 18px" }}>
                  <li>Approve once in your UPI app (PhonePe, GPay, Paytm…) with your UPI PIN.</li>
                  <li>₹1 is taken to check the account and refunded.</li>
                  <li>After that, {rupees(info.amount)} is paid automatically every {per}. No more reminders.</li>
                  <li>Cancel any time from your UPI app.</li>
                </ul>
                <button className="btn btn-ok" style={{ width: "100%", minHeight: 54, fontSize: 18 }} disabled={busy} onClick={approve}>
                  {busy ? "Opening…" : "Approve AutoPay"}
                </button>
              </>
            ) : (
              <p>{info.label}. {["CANCELLED", "CUSTOMER_CANCELLED", "EXPIRED", "LINK_EXPIRED"].includes(info.status) ? "Ask Paytoken for a new link." : "Paytoken will contact you if anything is needed."}</p>
            )}
          </>
        )}
      </div>
      <p className="muted" style={{ textAlign: "center", fontSize: 13, marginTop: 16 }}>Payments are handled securely by Cashfree Payments (RBI-authorised). Paytoken never sees your UPI PIN or bank details.</p>
    </main>
  );
}

export default function AutopayPage({ params }) {
  const { shopId } = use(params);
  return <Suspense fallback={<PaytokenLoader />}><AutopayInner shopId={shopId} /></Suspense>;
}
