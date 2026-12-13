import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { isUuid, indiaToday } from "@/lib/format";
import { popularItemIds } from "@/lib/order";

export const dynamic = "force-dynamic";

// Public menu for the customer page.
export async function GET(_req, { params }) {
  const { shopId } = await params;
  if (!isUuid(shopId)) return NextResponse.json({ error: "Shop not found" }, { status: 404 });
  const db = supabaseAdmin();
  const { data: shop, error: shopError } = await db
    .from("shops")
    .select("id, name, area, payment_mode, accepting_orders, upsell_item_id")
    .eq("id", shopId)
    .maybeSingle();
  if (shopError) return NextResponse.json({ error: "Could not load the shop" }, { status: 500 });
  if (!shop) return NextResponse.json({ error: "Shop not found" }, { status: 404 });
  const { data: items, error } = await db
    .from("menu_items")
    .select("id, name, category, price, counter_only")
    .eq("shop_id", shopId)
    .eq("available", true)
    .order("sort_order")
    .order("name");
  if (error) return NextResponse.json({ error: "Could not load the menu" }, { status: 500 });

  // "Popular today" badges from today's paid orders.
  const { data: today } = await db
    .from("orders")
    .select("items")
    .eq("shop_id", shopId)
    .eq("day", indiaToday())
    .in("status", ["paid", "handed_over"])
    .limit(500);
  return NextResponse.json({ shop, items, popular: popularItemIds(today || []) });
}
