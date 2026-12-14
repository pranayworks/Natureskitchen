import { NextResponse } from "next/server";
import { selectCompat } from "@/lib/dbCompat";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { isPlatformAdmin } from "@/lib/admin";
import { isUuid } from "@/lib/format";
import { invoicePdf } from "@/lib/invoice";
import { invoiceNo } from "@/lib/renewal";

export const dynamic = "force-dynamic";

// PDF bill for one client payment: GET /api/admin/invoice?id=<payment id>
export async function GET(req) {
  if (!(await isPlatformAdmin(req))) return NextResponse.json({ error: "Not allowed" }, { status: 403 });
  const id = new URL(req.url).searchParams.get("id");
  if (!isUuid(id)) return NextResponse.json({ error: "Invalid payment" }, { status: 400 });
  const db = supabaseAdmin();
  const { data: payment } = await selectCompat((c) => db.from("client_payments").select(c).eq("id", id).maybeSingle(),
    "id, shop_id, amount, paid_on, method, note, invoice_seq, period_from, period_to, kind", ["invoice_seq", "period_from", "period_to", "kind"]);
  if (payment && payment.invoice_seq == null) return NextResponse.json({ error: "Run the latest database update in Supabase (paytoken-update-all-pending.sql) to make invoices." }, { status: 400 });
  if (!payment) return NextResponse.json({ error: "Payment not found" }, { status: 404 });
  const { data: shop } = await db.from("shops").select("id, name, area, owner_id, owner_phone, plan_name").eq("id", payment.shop_id).maybeSingle();
  if (!shop) return NextResponse.json({ error: "Shop not found" }, { status: 404 });
  let ownerEmail = "";
  try { const { data } = await db.auth.admin.getUserById(shop.owner_id); ownerEmail = data?.user?.email || ""; } catch { /* optional */ }
  const bytes = await invoicePdf({ payment, shop, ownerEmail });
  const file = `${invoiceNo(payment)}-${shop.name.replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "shop"}.pdf`;
  return new Response(bytes, {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${file}"`, "Cache-Control": "no-store" },
  });
}
