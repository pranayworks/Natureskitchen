import { NextResponse } from "next/server";
import { selectCompat, writeCompat, missingColumn } from "@/lib/dbCompat";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { isPlatformAdmin } from "@/lib/admin";
import { indiaToday } from "@/lib/dates";
import { renewalsDue } from "@/lib/renewal";

export const dynamic = "force-dynamic";

// Clients whose plan ends within 3 days or has ended: shown as a popup on every team page.
export async function GET(req) {
  if (!(await isPlatformAdmin(req))) return NextResponse.json({ error: "Not allowed" }, { status: 403 });
  const today = indiaToday();
  const { data, error } = await selectCompat((c) => supabaseAdmin().from("shops").select(c).not("paid_until", "is", null).limit(5000),
    "id, name, area, owner_phone, plan_name, plan_amount, paid_until, suspended, slug, renewal_reminded_for, renewal_reminded_at, renewal_reminded_by, autopay_status",
    ["renewal_reminded_for", "renewal_reminded_at", "renewal_reminded_by", "autopay_status"]);
  if (error) return NextResponse.json({ error: "Could not load" }, { status: 500 });
  return NextResponse.json({
    today,
    whatsappApi: !!(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID),
    contact: process.env.NEXT_PUBLIC_COMPANY_PHONE || "",
    clients: renewalsDue(data || [], today).filter((s) => !(s.autopay_status === "ACTIVE" && s.days_left >= 0)),
  });
}
