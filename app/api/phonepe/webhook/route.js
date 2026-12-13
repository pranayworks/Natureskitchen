import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { verifyWebhookAuth } from "@/lib/phonepe";
import { confirmPayment } from "@/lib/payments";
import { isUuid } from "@/lib/format";

export const dynamic = "force-dynamic";

// "CT" + 32 hex characters -> uuid
const fromMerchantOrderId = (m) => {
  const hex = typeof m === "string" && /^CT[0-9a-f]{32}$/i.test(m) ? m.slice(2) : null;
  return hex && `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
};

// PhonePe calls this when a payment completes or fails. We check the shared
// secret, then ask PhonePe for the real status before giving a token.
export async function POST(req) {
  if (!verifyWebhookAuth(req.headers.get("authorization"))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json().catch(() => null);
  const orderId = body?.payload?.metaInfo?.udf1 || fromMerchantOrderId(body?.payload?.merchantOrderId);
  if (!isUuid(orderId)) return NextResponse.json({ ok: true }); // not one of ours

  const { data: order } = await supabaseAdmin()
    .from("orders")
    .select("id, status, token, amount, payment_mode")
    .eq("id", orderId)
    .maybeSingle();
  if (!order || order.payment_mode !== "phonepe") return NextResponse.json({ ok: true });

  try {
    await confirmPayment(order);
  } catch {
    return NextResponse.json({ error: "Could not confirm" }, { status: 500 }); // PhonePe retries
  }
  return NextResponse.json({ ok: true });
}
