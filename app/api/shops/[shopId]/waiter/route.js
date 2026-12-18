import { NextResponse } from "next/server";
import { selectCompat } from "@/lib/dbCompat";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { isUuid } from "@/lib/format";
import { hasFeature } from "@/lib/features";
import { clientHash } from "@/lib/secure";
import { isOpenAt } from "@/lib/hours";

export const dynamic = "force-dynamic";

const REASONS = ["waiter", "water", "bill"];
const fail = (error, status = 400, code = "invalid") => NextResponse.json({ error, code }, { status });

// A customer at a table taps "Call waiter". The KOT screen rings with the table number.
// Repeated taps from the same table within 2 minutes don't ring again; one phone can't call more than 6 times in 10 minutes.
export async function POST(req, { params }) {
  const { shopId } = await params;
  const b = await req.json().catch(() => null);
  const table = Number(b?.table);
  const reason = REASONS.includes(b?.reason) ? b.reason : "waiter";
  if (!isUuid(shopId) || !Number.isInteger(table) || table < 1 || table > 100) return fail("Invalid request");

  const db = supabaseAdmin();
  const { data: shop } = await selectCompat((c) => db.from("shops").select(c).eq("id", shopId).maybeSingle(),
    "id, suspended, accepting_orders, opens_at, closes_at, closed_days, features, table_count", ["features", "table_count"]);
  if (!shop || !hasFeature(shop, "tables") || table > Number(shop.table_count || 0)) return fail("This table isn't set up for calling. Please ask at the counter.", 400, "badTable");
  if (shop.suspended || !isOpenAt(shop)) return fail("The shop isn't taking calls right now.", 409, "closed");

  const client = clientHash(req);
  const since = (min) => new Date(Date.now() - min * 60000).toISOString();
  const { data: open, error: readErr } = await db.from("waiter_calls").select("id")
    .eq("shop_id", shopId).eq("table_no", table).eq("reason", reason).is("attended_at", null).gte("created_at", since(2)).limit(1);
  if (readErr) return fail("Calling isn't set up yet. Please ask at the counter.", 503, "notSetUp");
  if (open?.length) return NextResponse.json({ ok: true, again: true });
  const { count } = await db.from("waiter_calls").select("id", { count: "exact", head: true }).eq("client_hash", client).gte("created_at", since(10));
  if ((count || 0) >= 6) return fail("You've called several times. Staff are on their way.", 429, "tooMany");

  const { error } = await db.from("waiter_calls").insert({ shop_id: shopId, table_no: table, reason, client_hash: client });
  if (error) return fail("Could not call. Please ask at the counter.", 500, "failed");
  return NextResponse.json({ ok: true });
}
