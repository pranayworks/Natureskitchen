import { NextResponse } from "next/server";
import { selectCompat } from "@/lib/dbCompat";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { isPlatformAdmin } from "@/lib/admin";
import { indiaToday, planState } from "@/lib/dates";
import { renewalsDue, idleDays } from "@/lib/renewal";
import { monthlyValue } from "@/lib/plans";

export const dynamic = "force-dynamic";

// Monday of this week (India), as YYYY-MM-DD.
function weekStart(today) {
  const d = new Date(`${today}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

// The numbers on the team's Overview page. Each part fails quietly, so one missing table never blanks the page.
export async function GET(req) {
  if (!(await isPlatformAdmin(req))) return NextResponse.json({ error: "Not allowed" }, { status: 403 });
  const db = supabaseAdmin();
  const today = indiaToday();
  const monday = weekStart(today);
  const month = today.slice(0, 7);
  const safe = async (q) => { try { const { data } = await q; return data || []; } catch { return []; } };

  const [shops, leads, prospects, visits, marketing, settings, payments, usage] = await Promise.all([
    safe(selectCompat((c) => db.from("shops").select(c).limit(5000), "id, name, area, owner_phone, plan_name, suspended, paid_until, plan_amount, payment_mode, created_at, renewal_reminded_for, billing_cycle", ["renewal_reminded_for", "billing_cycle"])),
    safe(db.from("leads").select("id, name, shop_name, area, phone, status, created_at, source").order("created_at", { ascending: false }).limit(2000)),
    safe(db.from("prospects").select("id, shop_name, owner_name, phone, area, status, next_follow_up, last_visited_on, expected_value").limit(5000)),
    safe(db.from("prospect_visits").select("visited_on").gte("visited_on", monday).limit(5000)),
    safe(db.from("marketing_activities").select("done_on, cost, leads").gte("done_on", `${month}-01`).limit(5000)),
    safe(db.from("admin_settings").select("key, value")),
    safe(db.from("client_payments").select("amount, paid_on").gte("paid_on", `${month}-01`).limit(5000)),
    safe(db.rpc("client_usage")),
  ]);
  const use = Object.fromEntries(usage.map((u) => [u.shop_id, u]));
  const monthEnd = new Date(Date.UTC(+today.slice(0, 4), +today.slice(5, 7), 0)).toISOString().slice(0, 10);
  // Running clients with no real QR order for 3+ days (or none yet, after their first 3 days).
  const idle = shops.filter((s) => !s.suspended && use[s.id]).map((s) => {
    const days = idleDays(use[s.id].last_order_at);
    const age = (Date.now() - Date.parse(s.created_at)) / 86400000;
    return { id: s.id, name: s.name, area: s.area, owner_phone: s.owner_phone, idle_days: days, orders_30: use[s.id].orders_30, stale: days === null ? age >= 3 : days >= 3 };
  }).filter((s) => s.stale).sort((a, b) => (b.idle_days ?? 9999) - (a.idle_days ?? 9999)).slice(0, 10);
  const set = Object.fromEntries(settings.map((s) => [s.key, s.value]));
  const states = shops.map((s) => (s.suspended ? "paused" : planState(s.paid_until, today)));
  const active = shops.filter((s, i) => states[i] === "active" || states[i] === "due");

  return NextResponse.json({
    today,
    weekStart: monday,
    clients: {
      total: shops.length,
      active: active.length,
      overdue: states.filter((s) => s === "overdue").length,
      paused: states.filter((s) => s === "paused").length,
      dueSoon: states.filter((s) => s === "due").length,
      planValue: active.reduce((n, s) => n + monthlyValue(s.plan_amount, s.billing_cycle), 0),
      receivedThisMonth: payments.reduce((n, p) => n + p.amount, 0),
      target: Number(set.clients_target || 0),
      renewals: renewalsDue(shops, today).slice(0, 10),
      renewThisMonth: shops.filter((s) => !s.suspended && s.paid_until && s.paid_until >= today && s.paid_until <= monthEnd).reduce((n, s) => n + (s.plan_amount || 0), 0),
      idle,
      overdueList: shops.filter((s, i) => states[i] === "overdue").slice(0, 8).map((s) => ({ id: s.id, name: s.name, paid_until: s.paid_until })),
    },
    leads: {
      newCount: leads.filter((l) => l.status === "new").length,
      thisMonth: leads.filter((l) => l.created_at.slice(0, 7) === month).length,
      recent: leads.slice(0, 6),
    },
    visits: {
      thisWeek: visits.length,
      target: Number(set.visits_per_week || 0),
      toVisit: prospects.filter((p) => p.status === "to_visit").length,
      dueToday: prospects.filter((p) => p.next_follow_up && p.next_follow_up <= today && !["won", "lost"].includes(p.status))
        .sort((a, b) => a.next_follow_up.localeCompare(b.next_follow_up)).slice(0, 10),
      pipeline: Object.fromEntries(["to_visit", "visited", "interested", "demo_done", "won", "lost"].map((k) => [k, prospects.filter((p) => p.status === k).length])),
      pipelineValue: prospects.filter((p) => ["interested", "demo_done"].includes(p.status)).reduce((n, p) => n + (p.expected_value || 0), 0),
    },
    marketing: {
      spendThisMonth: marketing.reduce((n, m) => n + m.cost, 0),
      leadsThisMonth: marketing.reduce((n, m) => n + m.leads, 0),
      activitiesThisMonth: marketing.length,
    },
  });
}
