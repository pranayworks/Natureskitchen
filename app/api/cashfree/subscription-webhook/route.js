import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { verifyCashfreeSignature, shopIdFromSubscription } from "@/lib/cashfree";
import { recordAutopayCharge, autopayLabel } from "@/lib/autopay";
import { logActivity } from "@/lib/activity";

export const dynamic = "force-dynamic";

// Cashfree Subscriptions webhook (set it in Cashfree → Developers → Webhooks → Subscriptions):
//   https://<your site>/api/cashfree/subscription-webhook
// Events: SUBSCRIPTION_STATUS_CHANGED, SUBSCRIPTION_AUTH_STATUS, SUBSCRIPTION_PAYMENT_SUCCESS,
//         SUBSCRIPTION_PAYMENT_FAILED, SUBSCRIPTION_PAYMENT_CANCELLED, SUBSCRIPTION_PAYMENT_NOTIFICATION_INITIATED
export async function POST(req) {
  const raw = await req.text();
  if (!verifyCashfreeSignature(raw, req.headers.get("x-webhook-timestamp"), req.headers.get("x-webhook-signature"))) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }
  let body;
  try { body = JSON.parse(raw); } catch { return NextResponse.json({ ok: true }); }
  const type = String(body?.type || "");
  const d = body?.data || {};
  const subId = d.subscription_id || d.subscription_details?.subscription_id || "";
  const shopId = shopIdFromSubscription(subId);
  if (!shopId) return NextResponse.json({ ok: true }); // not ours, or a test ping

  const db = supabaseAdmin();
  const { data: shop } = await db.from("shops")
    .select("id, name, paid_until, billing_cycle, autopay_subscription_id, autopay_status, autopay_amount")
    .eq("id", shopId).maybeSingle();
  // Only the shop's current AutoPay counts (an old, replaced link can't change anything).
  if (!shop || shop.autopay_subscription_id !== subId) return NextResponse.json({ ok: true });
  const now = new Date().toISOString();
  const set = (patch) => db.from("shops").update({ ...patch, autopay_updated_at: now }).eq("id", shop.id);

  try {
    if (type === "SUBSCRIPTION_STATUS_CHANGED") {
      const s = d.subscription_details || {};
      const status = String(s.subscription_status || "");
      if (status) {
        await set({ autopay_status: status, ...(s.next_schedule_date ? { autopay_next_date: String(s.next_schedule_date).slice(0, 10) } : {}) });
        if (status !== shop.autopay_status) await logActivity(db, null, { action: "AutoPay status", type: "client", id: shop.id, name: shop.name, details: autopayLabel(status) });
      }
    } else if (type === "SUBSCRIPTION_AUTH_STATUS") {
      const ok = String(d.payment_status || "") === "SUCCESS";
      await set(ok ? { autopay_status: "ACTIVE", autopay_note: "" } : { autopay_note: String(d.failure_details?.failure_reason || "Approval failed").slice(0, 200) });
      await logActivity(db, null, { action: ok ? "AutoPay approved" : "AutoPay approval failed", type: "client", id: shop.id, name: shop.name, details: ok ? "Owner approved AutoPay in their UPI app" : String(d.failure_details?.failure_reason || "") });
    } else if (type === "SUBSCRIPTION_PAYMENT_SUCCESS" && String(d.payment_type || "CHARGE") === "CHARGE") {
      const amount = Math.round(Number(d.payment_amount || shop.autopay_amount || 0));
      if (amount > 0) await recordAutopayCharge(db, shop, { amount, ref: `cf_${d.cf_payment_id || d.payment_id || ""}` });
    } else if (type === "SUBSCRIPTION_PAYMENT_FAILED") {
      const why = String(d.failure_details?.failure_reason || "Payment failed").slice(0, 200);
      await set({ autopay_status: "PAYMENT_FAILED", autopay_note: why });
      await logActivity(db, null, { action: "AutoPay charge failed", type: "client", id: shop.id, name: shop.name, details: why });
    }
  } catch {
    return NextResponse.json({ error: "Could not save" }, { status: 500 }); // Cashfree will retry
  }
  return NextResponse.json({ ok: true });
}
