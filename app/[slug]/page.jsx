import { notFound, redirect } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { validSlug } from "@/lib/slug";

export const dynamic = "force-dynamic";

// Short shop links: /ravi-tea opens that shop's menu.
export default async function ShortLink({ params }) {
  const { slug } = await params;
  const s = String(slug || "").toLowerCase();
  if (!validSlug(s)) notFound();
  let id = null;
  try {
    const { data } = await supabaseAdmin().from("shops").select("id").eq("slug", s).maybeSingle();
    id = data?.id || null;
  } catch { /* fall through to not found */ }
  if (!id) notFound();
  redirect(`/s/${id}`);
}
