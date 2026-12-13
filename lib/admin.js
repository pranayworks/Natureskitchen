import "server-only";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

// Platform admins are listed by their Supabase user ID in PLATFORM_ADMIN_IDS (comma separated).
// IDs can't be claimed by signing up, unlike email addresses. The caller proves who they
// are with their login token (Authorization: Bearer …), which Supabase verifies.
// Returns { id, email } for a team member (so actions can be logged), or false.
export async function isPlatformAdmin(req) {
  const allowed = (process.env.PLATFORM_ADMIN_IDS || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (!allowed.length) return false;
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token || token.length > 4096) return false;
  const { data, error } = await supabaseAdmin().auth.getUser(token);
  if (error || !data?.user?.id || !allowed.includes(data.user.id)) return false;
  return { id: data.user.id, email: data.user.email || "" };
}
