import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { isUuid } from "@/lib/format";
import { confirmPhonePe } from "@/lib/payments";

export const dynamic = "force-dynamic";

// The customer's phone reads its own order with the secret code from its link.
export async function GET(req, { params }) {
  const { orderId } = await params;
  const code = new URL(req.url).searchParams.get("c");
  if (!isUuid(orderId) || !code || code.length > 64) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const db = supabaseAdmin();
  const { data: order } = await db
    .from("orders")
    .select("id, shop_id, token, items, amount, status, payment_mode, payment_ref, access_code, shops(name)")
    .eq("id", orderId)
    .maybeSingle();
  if (!order || order.access_code !== code) return NextResponse.json({ error: "Not found" }, { status: 404 });

  let { token, status } = order;
  if (status === "awaiting_payment" && order.payment_mode === "phonepe") {
    try {
      const t = await confirmPhonePe(order);
      if (t) {
        token = t;
        status = "paid";
      }
    } catch {
      // PhonePe unreachable or amount mismatch: keep waiting; the webhook may still confirm it.
    }
  }

  return NextResponse.json({
    shopId: order.shop_id,
    shopName: order.shops?.name || "",
    token,
    status,
    items: order.items,
    amount: order.amount,
    paymentRef: order.payment_ref || "",
  });
}
