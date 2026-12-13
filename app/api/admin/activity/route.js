import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { isPlatformAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

// Team activity log, newest first. ?target=<id> shows one client's history.
export async function GET(req) {
  if (!(await isPlatformAdmin(req))) return NextResponse.json({ error: "Not allowed" }, { status: 403 });
  const target = new URL(req.url).searchParams.get("target");
  let q = supabaseAdmin().from("admin_activity").select("id, at, actor_email, action, target_type, target_id, target_name, details").order("at", { ascending: false }).limit(1000);
  if (target && target.length <= 60) q = q.eq("target_id", target);
  const { data, error } = await q;
  if (error) return NextResponse.json({ error: "This page needs the database update. In Supabase open SQL Editor, paste the whole paytoken-update-all-pending.sql file and press Run, then refresh this page." }, { status: 500 });
  return NextResponse.json({ items: data || [] });
}
