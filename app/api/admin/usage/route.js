import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { isPlatformAdmin } from "@/lib/admin";
import { usageReport } from "@/lib/usage";

export const dynamic = "force-dynamic";

// Storage meter on the team Overview page.
export async function GET(req) {
  if (!(await isPlatformAdmin(req))) return NextResponse.json({ error: "Not allowed" }, { status: 403 });
  const { data, error } = await supabaseAdmin().rpc("system_usage");
  if (error) return NextResponse.json({ error: /system_usage/.test(error.message || "") ? "Run database update 026 to see storage use." : "Could not read storage use." }, { status: 503 });
  return NextResponse.json(usageReport(data));
}
