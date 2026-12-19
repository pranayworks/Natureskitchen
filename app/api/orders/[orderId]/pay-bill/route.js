import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { isUuid } from "@/lib/format";
import { safeEqual } from "@/lib/secure";
import { startTablePay, testConfirm } from "@/lib/tablePay";

export const dynamic = "force-dynamic";

// The customer pays the whole table bill from the table QR (from any order's token page at that table).
// body: { code, phone? }  → starts a payment
//       { code, testPay: paymentId } → TEST MODE ONLY: simulate the payment succeeding
export async function POST(req, { params }) {
  const { orderId } = await params;
  const body = await req.json().catch(() => null);
  const code = body?.code;
  const fail = (error, status, codeName) => NextResponse.json({ error, code: codeName }, { status });
  if (!isUuid(orderId) || typeof code !== "string" || code.length > 64) return fail("Not found", 404, "notFound");

  const db = supabaseAdmin();
  const { data: order } = await db.from("orders").select("id, shop_id, access_code, payment_mode, session_id, status").eq("id", orderId).maybeSingle();
  if (!order || !safeEqual(order.access_code, code)) return fail("Not found", 404, "notFound");
  if (order.payment_mode !== "table" || !order.session_id) return fail("This order isn't on a table bill.", 400, "notTable");

  if (body?.testPay) {
    if (!isUuid(body.testPay)) return fail("Not found", 404, "notFound");
    const { data: pay } = await db.from("table_payments").select("id, session_id, mode, status, shops(payment_mode)").eq("id", body.testPay).maybeSingle();
    if (!pay || pay.session_id !== order.session_id) return fail("Not found", 404, "notFound");
    if (pay.mode !== "test" || pay.shops?.payment_mode !== "test") return fail("Test payments are switched off for this shop", 403, "noTest");
    if (pay.status === "awaiting") await testConfirm(pay);
    return NextResponse.json({ ok: true });
  }

  const site = (process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin).replace(/\/+$/, "");
  const r = await startTablePay({ order, phone: typeof body?.phone === "string" ? body.phone.trim() : "", site });
  if (r.error) return fail(r.error, r.status, r.code);
  return NextResponse.json(r.ok);
}
