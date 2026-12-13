import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { isUuid } from "@/lib/format";
import { validateLines, priceOrder } from "@/lib/order";
import { createPayment, phonepeConfigured } from "@/lib/phonepe";

export const dynamic = "force-dynamic";

const fail = (message, status = 400) => NextResponse.json({ error: message }, { status });

// Customer places an order. The server sets the prices from the database.
export async function POST(req) {
  const body = await req.json().catch(() => null);
  const shopId = body?.shopId;
  const lines = validateLines(body?.lines);
  if (!isUuid(shopId) || !lines) return fail("Invalid order");

  const db = supabaseAdmin();
  const { data: shop, error: shopError } = await db.from("shops").select("id, payment_mode, accepting_orders").eq("id", shopId).maybeSingle();
  if (shopError) return fail("Could not load the shop", 500);
  if (!shop) return fail("Shop not found", 404);
  if (!shop.accepting_orders) return fail("This shop is not taking QR orders right now. Please order at the counter.");

  const { data: menu } = await db.from("menu_items").select("id, name, price, available, counter_only").eq("shop_id", shopId);
  const { items, amount } = priceOrder(lines, menu || []);
  if (!items.length || amount <= 0) return fail("None of these items can be ordered online.");

  if (shop.payment_mode === "phonepe" && !phonepeConfigured()) return fail("Online payment is not set up yet. Please pay at the counter.", 503);

  const { data: order, error } = await db
    .from("orders")
    .insert({ shop_id: shopId, items, amount, payment_mode: shop.payment_mode })
    .select("id, access_code")
    .single();
  if (error) return fail("Could not create the order", 500);

  if (shop.payment_mode === "test") {
    return NextResponse.json({ orderId: order.id, code: order.access_code, mode: "test", amount, items });
  }

  const site = process.env.NEXT_PUBLIC_SITE_URL;
  const redirectUrl = `${site}/s/${shopId}/o/${order.id}?c=${order.access_code}`;
  try {
    const pay = await createPayment({ orderId: order.id, amountRupees: amount, redirectUrl });
    return NextResponse.json({ orderId: order.id, code: order.access_code, mode: "phonepe", redirectUrl: pay.redirectUrl });
  } catch {
    await db.from("orders").update({ status: "cancelled" }).eq("id", order.id);
    return fail("Payment could not start. Please try again.", 502);
  }
}
