import "server-only";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

// Platform admins are listed by their Supabase user ID in PLATFORM_ADMIN_IDS (comma separated).
// IDs can't be claimed by signing up, unlike email addresses. The caller proves who they
// are with their login token (Authorization: Bearer …), which Supabase verifies.
export async function isPlatformAdmin(req) {
  const allowed = (process.env.PLATFORM_ADMIN_IDS || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (!allowed.length) return false;
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token || token.length > 4096) return false;
  const { data, error } = await supabaseAdmin().auth.getUser(token);
  return !error && !!data?.user?.id && allowed.includes(data.user.id);
}
