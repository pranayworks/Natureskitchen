import { NextResponse } from "next/server";
import { selectCompat, writeCompat, missingColumn } from "@/lib/dbCompat";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { isUuid } from "@/lib/format";
import { confirmPayment } from "@/lib/payments";
import { safeEqual } from "@/lib/secure";
import { minutesPerOrder, estimateMinutes } from "@/lib/waitTime";

export const dynamic = "force-dynamic";

const COLUMNS =
  "id, shop_id, day, token, items, amount, status, payment_mode, payment_ref, access_code, ready_at, paid_at, cash_received_at, feedback, table_no, pickup_at, shops(name, google_review_url)";

// The customer's phone reads its own order with the secret code from its link.
export async function GET(req, { params }) {
  const { orderId } = await params;
  const code = new URL(req.url).searchParams.get("c");
  if (!isUuid(orderId) || !code || code.length > 64) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const db = supabaseAdmin();
  const load = () => selectCompat((c) => db.from("orders").select(c).eq("id", orderId).maybeSingle(), COLUMNS, ["cash_received_at", "table_no", "pickup_at"]);
  let { data: order } = await load();
  if (!order || !safeEqual(order.access_code, code)) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (order.status === "awaiting_payment" && (order.payment_mode === "phonepe" || order.payment_mode === "cashfree")) {
    try {
      if (await confirmPayment(order)) order = (await load()).data; // now paid: re-read token and PIN
    } catch {
      // Gateway unreachable or amount mismatch: keep waiting; the webhook may still confirm it.
    }
  }

  // How many paid orders before this one are still being prepared.
  let ahead = 0;
  let etaMin = null;
  const later = order.pickup_at && new Date(order.pickup_at).getTime() - Date.now() > 20 * 60000;
  if (order.status === "paid" && order.token && !order.ready_at && !later) {
    const { count } = await db
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("shop_id", order.shop_id)
      .eq("day", order.day)
      .eq("status", "paid")
      .is("ready_at", null)
      .lt("token", order.token);
    ahead = count || 0;

    // Recent finished orders today, to see how fast this shop is working right now.
    const { data: done } = await db
      .from("orders")
      .select("ready_at, handed_over_at")
      .eq("shop_id", order.shop_id)
      .eq("day", order.day)
      .in("status", ["paid", "handed_over"])
      .gte("paid_at", new Date(Date.now() - 2 * 3600 * 1000).toISOString())
      .order("paid_at", { ascending: false })
      .limit(40);
    const perOrder = minutesPerOrder((done || []).map((d) => d.ready_at || d.handed_over_at).filter(Boolean));
    const waitedMin = order.paid_at ? (Date.now() - new Date(order.paid_at).getTime()) / 60000 : 0;
    etaMin = estimateMinutes({ ahead, perOrder, waitedMin });
  }

  const paid = order.status === "paid" || order.status === "handed_over";
  return NextResponse.json({
    ready: !!order.ready_at,
    ahead,
    etaMin,
    shopId: order.shop_id,
    shopName: order.shops?.name || "",
    reviewUrl: order.shops?.google_review_url || "",
    token: order.token,
    status: order.status,
    items: order.items,
    amount: order.amount,
    paymentRef: order.payment_mode === "cash" ? "" : order.payment_ref || "",
    paymentMode: order.payment_mode,
    cashDue: order.payment_mode === "cash" && order.status === "paid" && !order.cash_received_at,
    canRate: paid && !order.feedback,
    feedback: order.feedback || "",
    table: order.table_no || null,
    pickupAt: order.pickup_at || null,
  });
}
