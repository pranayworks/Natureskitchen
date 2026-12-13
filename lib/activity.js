import "server-only";

// Writes one line to the team's activity log. Never throws: logging must not break the action itself.
// actor: { id, email } from isPlatformAdmin, or null for automatic jobs ("System").
export async function logActivity(db, actor, { action, type = "", id = "", name = "", details = "" }) {
  try {
    await db.from("admin_activity").insert({
      actor_id: actor?.id || null,
      actor_email: String(actor?.email || (actor ? "" : "System")).slice(0, 200),
      action: String(action).slice(0, 60),
      target_type: String(type).slice(0, 30),
      target_id: String(id || "").slice(0, 60),
      target_name: String(name || "").slice(0, 120),
      details: String(details || "").slice(0, 500),
    });
  } catch {
    /* ignore */
  }
}
