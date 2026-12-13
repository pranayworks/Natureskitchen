import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { cleanText } from "@/lib/secure";
import { isPlatformAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";
const fail = (message, status = 400) => NextResponse.json({ error: message }, { status });
const COLS = "id, person_name, shop_name, area, quote, approved, sort, created_at, photo_url, rating";
const refreshSite = () => { try { revalidatePath("/"); revalidatePath("/why-paytoken"); } catch { /* not available in tests */ } };

// Testimonials are managed only by the Paytoken team (PLATFORM_ADMIN_IDS).
export async function GET(req) {
  if (!(await isPlatformAdmin(req))) return fail("Not allowed", 403);
  const { data, error } = await supabaseAdmin().from("testimonials").select(COLS).order("sort").order("created_at", { ascending: false });
  if (error) return fail("Could not load", 500);
  return NextResponse.json({ testimonials: data });
}

export async function POST(req) {
  if (!(await isPlatformAdmin(req))) return fail("Not allowed", 403);
  const b = await req.json().catch(() => ({}));
  const row = {
    person_name: cleanText(b.personName, 60),
    shop_name: cleanText(b.shopName, 80),
    area: cleanText(b.area, 60),
    quote: cleanText(b.quote, 400),
    approved: b.approved !== false, // shown on the website straight away unless the team unticks it
    rating: Number.isInteger(b.rating) && b.rating >= 1 && b.rating <= 5 ? b.rating : 5,
  };
  if (row.person_name.length < 2 || row.shop_name.length < 2) return fail("Name and shop name are needed.");
  if (row.quote.length < 10) return fail("The quote is too short.");
  const { data, error } = await supabaseAdmin().from("testimonials").insert(row).select("id").single();
  if (error) return fail("Could not save", 500);
  refreshSite();
  return NextResponse.json({ ok: true, id: data?.id });
}

export async function PATCH(req) {
  if (!(await isPlatformAdmin(req))) return fail("Not allowed", 403);
  const b = await req.json().catch(() => ({}));
  if (typeof b.id !== "string") return fail("Invalid update");
  const patch = {};
  if (typeof b.approved === "boolean") patch.approved = b.approved;
  if (Number.isInteger(b.sort) && Math.abs(b.sort) < 1000) patch.sort = b.sort;
  if (!Object.keys(patch).length) return fail("Invalid update");
  const { error } = await supabaseAdmin().from("testimonials").update(patch).eq("id", b.id);
  if (error) return fail("Could not update", 500);
  refreshSite();
  return NextResponse.json({ ok: true });
}

export async function DELETE(req) {
  if (!(await isPlatformAdmin(req))) return fail("Not allowed", 403);
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return fail("Invalid");
  const { error } = await supabaseAdmin().from("testimonials").delete().eq("id", id);
  if (error) return fail("Could not delete", 500);
  refreshSite();
  return NextResponse.json({ ok: true });
}
