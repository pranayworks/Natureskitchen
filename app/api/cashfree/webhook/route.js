import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { verifyCashfreeSignature, fromCashfreeOrderId } from "@/lib/cashfree";
import { confirmPayment } from "@/lib/payments";
import { confirmTablePayment } from "@/lib/tablePay";

export const dynamic = "force-dynamic";

// Cashfree calls this when a payment succeeds or fails. We check the signature,
// then ask Cashfree for the real order status before giving a token.
export async function POST(req) {
  const raw = await req.text();
  const ok = verifyCashfreeSignature(raw, req.headers.get("x-webhook-timestamp"), req.headers.get("x-webhook-signature"));
  if (!ok) return NextResponse.json({ error: "Invalid signature" }, { status: 401 });

  let body;
  try { body = JSON.parse(raw); } catch { return NextResponse.json({ ok: true }); }
  const orderId = fromCashfreeOrderId(body?.data?.order?.order_id);
  if (!orderId) return NextResponse.json({ ok: true }); // not one of ours (or a test ping)

  const { data: order } = await supabaseAdmin()
    .from("orders")
    .select("id, status, token, amount, payment_mode")
    .eq("id", orderId)
    .maybeSingle();
  if (!order) {
    // Not a food order: maybe a table bill paid from the table QR.
    const { data: pay } = await supabaseAdmin().from("table_payments").select("id, amount, mode, status").eq("id", orderId).maybeSingle();
    if (!pay || pay.mode !== "cashfree") return NextResponse.json({ ok: true });
    try { await confirmTablePayment(pay); } catch { return NextResponse.json({ error: "Could not confirm" }, { status: 500 }); }
    return NextResponse.json({ ok: true });
  }
  if (order.payment_mode !== "cashfree") return NextResponse.json({ ok: true });

  try {
    await confirmPayment(order);
  } catch {
    return NextResponse.json({ error: "Could not confirm" }, { status: 500 }); // Cashfree retries
  }
  return NextResponse.json({ ok: true });
}
