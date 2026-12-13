import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { isUuid } from "@/lib/format";
import { confirmPayment } from "@/lib/payments";

export const dynamic = "force-dynamic";

// The customer's phone reads its own order with the secret code from its link.
export async function GET(req, { params }) {
  const { orderId } = await params;
  const code = new URL(req.url).searchParams.get("c");
  if (!isUuid(orderId) || !code || code.length > 64) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const db = supabaseAdmin();
  const { data: order } = await db
    .from("orders")
    .select("id, shop_id, day, token, items, amount, status, payment_mode, payment_ref, access_code, ready_at, shops(name)")
    .eq("id", orderId)
    .maybeSingle();
  if (!order || order.access_code !== code) return NextResponse.json({ error: "Not found" }, { status: 404 });

  let { token, status } = order;
  if (status === "awaiting_payment" && (order.payment_mode === "phonepe" || order.payment_mode === "cashfree")) {
    try {
      const t = await confirmPayment(order);
      if (t) {
        token = t;
        status = "paid";
      }
    } catch {
      // Gateway unreachable or amount mismatch: keep waiting; the webhook may still confirm it.
    }
  }

  // How many paid orders before this one are still being prepared.
  let ahead = 0;
  if (status === "paid" && token && !order.ready_at) {
    const { count } = await db
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("shop_id", order.shop_id)
      .eq("day", order.day)
      .eq("status", "paid")
      .is("ready_at", null)
      .lt("token", token);
    ahead = count || 0;
  }

  return NextResponse.json({
    ready: !!order.ready_at,
    ahead,
    shopId: order.shop_id,
    shopName: order.shops?.name || "",
    token,
    status,
    items: order.items,
    amount: order.amount,
    paymentRef: order.payment_ref || "",
  });
}
