import "server-only";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { DEFAULT_PLANS } from "@/lib/plans";

const COLS = "id, key, name, tagline, monthly_price, yearly_price, setup_fee, features, badge, highlight, show_on_website, active, sort";

// Plans from the database. Falls back to the built-in list if the plans update hasn't been run yet.
// website: only the plans marked "show on website".
export async function getPlans({ website = false, includeHidden = true } = {}) {
  try {
    let q = supabaseAdmin().from("plans").select(COLS).order("sort").order("created_at");
    if (!includeHidden || website) q = q.eq("active", true);
    if (website) q = q.eq("show_on_website", true);
    const { data, error } = await q;
    if (error) throw error;
    return { plans: data || [], fromDatabase: true };
  } catch {
    const list = DEFAULT_PLANS.filter((p) => (website ? p.show_on_website && p.active : true));
    return { plans: list, fromDatabase: false };
  }
}
