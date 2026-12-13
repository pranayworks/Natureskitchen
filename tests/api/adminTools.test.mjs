// Team console tools: invoices, renewal reminders (popup + daily job), activity log, client sales.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { db, resetDb, fakeUsers, fakeRpc } from "./fakeDb.mjs";

process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-key-1234567890";
process.env.PLATFORM_ADMIN_IDS = "admin-id-1";
process.env.NEXT_PUBLIC_SITE_URL = "https://paytoken.test";
process.env.CRON_SECRET = "cron-secret-123456";
const clients = await import("../../app/api/admin/clients/route.js");
const invoice = await import("../../app/api/admin/invoice/route.js");
const renewals = await import("../../app/api/admin/renewals/route.js");
const activity = await import("../../app/api/admin/activity/route.js");
const cron = await import("../../app/api/cron/renewals/route.js");
const { daysLeft, renewalsDue, renewalMessage, invoiceNo, whenText, idleDays } = await import("../../lib/renewal.js");
const { indiaToday, addMonths } = await import("../../lib/dates.js");

const SHOP = "aaaaaaaa-0000-4000-8000-0000000000a1";
const today = indiaToday();
const plusDays = (n) => { const d = new Date(`${today}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

beforeEach(() => {
  resetDb();
  fakeUsers["admin-token"] = { id: "admin-id-1", email: "pranay@paytoken.test" };
  fakeUsers["shop-token"] = { id: "owner-1", email: "ravi@example.com" };
  db.shops.push({ id: SHOP, name: "Ravi Tea", area: "Ameerpet", owner_id: "owner-1", owner_phone: "9876543210", plan_name: "Monthly", plan_amount: 499, paid_until: plusDays(2), suspended: false, created_at: new Date(Date.now() - 20 * 86400000).toISOString(), payment_mode: "test" });
  delete process.env.WHATSAPP_TOKEN; delete process.env.WHATSAPP_PHONE_NUMBER_ID; delete process.env.RESEND_API_KEY;
});
const req = (url, method = "GET", body, token = "admin-token") => new Request(`https://x.test${url}`, {
  method, headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined,
});
const json = async (r) => ({ status: r.status, json: await r.json() });

test("renewal helpers: days left, who is due, the message", () => {
  assert.equal(daysLeft(plusDays(3), today), 3);
  assert.equal(daysLeft(plusDays(-2), today), -2);
  assert.equal(whenText(0), "ends today");
  assert.equal(whenText(-3), "ended 3 days ago");
  const list = renewalsDue([
    { id: "a", name: "A", paid_until: plusDays(3) }, { id: "b", name: "B", paid_until: plusDays(4) },
    { id: "c", name: "C", paid_until: plusDays(-1), renewal_reminded_for: plusDays(-1) }, { id: "d", name: "D", paid_until: plusDays(1), suspended: true },
    { id: "e", name: "E", paid_until: null },
  ], today);
  assert.deepEqual(list.map((s) => s.id), ["c", "a"], "3 days or less, or ended; not paused, not far away");
  assert.equal(list[0].reminded, true);
  assert.equal(list[1].reminded, false);
  const msg = renewalMessage({ name: "Ravi Tea", plan_name: "Monthly", plan_amount: 499, paid_until: plusDays(2) });
  assert.match(msg, /Ravi Tea/); assert.match(msg, /ends in 2 days/); assert.match(msg, /₹499/);
  assert.equal(invoiceNo({ paid_on: "2026-12-14", invoice_seq: 7 }), "PT-2026-0007");
  assert.equal(idleDays(null), null);
  assert.equal(idleDays(new Date(Date.now() - 5 * 86400000).toISOString()), 5);
});

test("only the team can open invoices, reminders and the activity log", async () => {
  for (const token of ["shop-token", null]) {
    assert.equal((await renewals.GET(req("/api/admin/renewals", "GET", null, token))).status, 403);
    assert.equal((await activity.GET(req("/api/admin/activity", "GET", null, token))).status, 403);
    assert.equal((await invoice.GET(req(`/api/admin/invoice?id=${SHOP}`, "GET", null, token))).status, 403);
  }
});

test("recording a payment saves the plan period, logs who did it, and makes a PDF invoice", async () => {
  const r = await json(await clients.POST(req("/api/admin/clients", "POST", { action: "payment", shopId: SHOP, amount: 499, months: 1, method: "UPI", note: "ref 4321" })));
  assert.equal(r.status, 200);
  const pay = db.client_payments[0];
  assert.equal(r.json.paymentId, pay.id);
  assert.equal(pay.period_from, plusDays(2));
  assert.equal(pay.period_to, addMonths(plusDays(2), 1));
  assert.equal(db.shops[0].paid_until, addMonths(plusDays(2), 1));
  const log = db.admin_activity.at(-1);
  assert.equal(log.action, "Recorded payment");
  assert.equal(log.actor_email, "pranay@paytoken.test");
  assert.equal(log.target_name, "Ravi Tea");
  assert.match(log.details, /₹499 by UPI/);

  pay.invoice_seq = 12;
  const pdf = await invoice.GET(req(`/api/admin/invoice?id=${pay.id}`));
  assert.equal(pdf.status, 200);
  assert.equal(pdf.headers.get("content-type"), "application/pdf");
  assert.match(pdf.headers.get("content-disposition"), /PT-\d{4}-0012-Ravi-Tea\.pdf/);
  const bytes = Buffer.from(await pdf.arrayBuffer());
  assert.equal(bytes.subarray(0, 5).toString(), "%PDF-");
  assert.ok(bytes.length > 1000);
});

test("invoice works with emoji/Telugu shop names (unprintable characters are dropped, not a crash)", async () => {
  db.shops[0].name = "రవి Tea ☕";
  db.client_payments.push({ id: "bbbbbbbb-0000-4000-8000-0000000000b1", shop_id: SHOP, amount: 999, paid_on: today, method: "Cash", note: "", invoice_seq: 1 });
  const pdf = await invoice.GET(req("/api/admin/invoice?id=bbbbbbbb-0000-4000-8000-0000000000b1"));
  assert.equal(pdf.status, 200);
  assert.equal(Buffer.from(await pdf.arrayBuffer()).subarray(0, 5).toString(), "%PDF-");
});

test("popup lists plans ending soon; marking a reminder sent is remembered and logged", async () => {
  let r = await json(await renewals.GET(req("/api/admin/renewals")));
  assert.equal(r.json.clients.length, 1);
  assert.equal(r.json.clients[0].reminded, false);
  assert.equal(r.json.whatsappApi, false);
  const m = await json(await clients.POST(req("/api/admin/clients", "POST", { action: "reminded", shopId: SHOP })));
  assert.equal(m.status, 200);
  assert.equal(db.shops[0].renewal_reminded_for, db.shops[0].paid_until);
  assert.equal(db.shops[0].renewal_reminded_by, "pranay@paytoken.test");
  r = await json(await renewals.GET(req("/api/admin/renewals")));
  assert.equal(r.json.clients[0].reminded, true);
  assert.equal(db.admin_activity.at(-1).action, "Sent renewal reminder");
  // After renewal, the new end date is far away, so it leaves the list.
  await clients.POST(req("/api/admin/clients", "POST", { action: "payment", shopId: SHOP, amount: 499, months: 1 }));
  r = await json(await renewals.GET(req("/api/admin/renewals")));
  assert.equal(r.json.clients.length, 0);
});

test("auto-send says clearly when the WhatsApp API isn't set up", async () => {
  const r = await json(await clients.POST(req("/api/admin/clients", "POST", { action: "sendReminder", shopId: SHOP })));
  assert.equal(r.status, 502);
  assert.match(r.json.error, /isn't set up/);
  assert.equal(db.shops[0].renewal_reminded_for, undefined);
});

test("daily job: needs the cron secret; sends each due client one WhatsApp reminder and remembers it", async () => {
  assert.equal((await cron.GET(req("/api/cron/renewals", "GET", null, "wrong"))).status, 401);
  process.env.WHATSAPP_TOKEN = "wa-token"; process.env.WHATSAPP_PHONE_NUMBER_ID = "123";
  const sent = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => { sent.push({ url: String(url), body: JSON.parse(init.body) }); return new Response(JSON.stringify({ messages: [{ id: "x" }] }), { status: 200 }); };
  try {
    db.shops.push({ id: "aaaaaaaa-0000-4000-8000-0000000000a2", name: "Far away", owner_phone: "9876500000", paid_until: plusDays(20), suspended: false, plan_amount: 499 });
    db.shops.push({ id: "aaaaaaaa-0000-4000-8000-0000000000a3", name: "Already ended", owner_phone: "9876500001", paid_until: plusDays(-3), suspended: false, plan_amount: 499 });
    let r = await json(await cron.GET(req("/api/cron/renewals", "GET", null, "cron-secret-123456")));
    assert.equal(r.json.sent, 1, JSON.stringify(r.json));
    assert.equal(sent.length, 1);
    assert.equal(sent[0].body.to, "919876543210");
    assert.equal(sent[0].body.template.name, "paytoken_plan_renewal");
    assert.equal(sent[0].body.template.components[0].parameters[0].text, "Ravi Tea");
    assert.equal(db.shops[0].renewal_reminded_by, "Automatic");
    assert.equal(db.admin_activity.at(-1).actor_email, "System");
    // Running again the same day doesn't message them twice.
    r = await json(await cron.GET(req("/api/cron/renewals", "GET", null, "cron-secret-123456")));
    assert.equal(r.json.sent, 0);
    assert.equal(sent.length, 1);
  } finally { globalThis.fetch = realFetch; }
});

test("clients list includes each shop's sales (to spot shops that stopped using it)", async () => {
  fakeRpc.client_usage = () => ({ data: [{ shop_id: SHOP, orders_7: 4, revenue_7: 120, orders_prev_7: 9, orders_30: 30, revenue_30: 900, last_order_at: new Date().toISOString(), daily: Array(14).fill(1) }], error: null });
  const r = await json(await clients.GET(req("/api/admin/clients")));
  assert.equal(r.json.clients[0].usage.orders_7, 4);
  assert.equal(r.json.clients[0].usage.revenue_30, 900);
  delete fakeRpc.client_usage;
  const r2 = await json(await clients.GET(req("/api/admin/clients")));
  assert.equal(r2.status, 200, "the list still loads before the database update is run");
  assert.equal(r2.json.clients[0].usage, null);
});

test("edits are logged with what changed; pause/resume too", async () => {
  await clients.POST(req("/api/admin/clients", "POST", { action: "update", shopId: SHOP, planAmount: 699 }));
  assert.equal(db.admin_activity.at(-1).action, "Edited");
  assert.match(db.admin_activity.at(-1).details, /plan price: 499 → 699/);
  await clients.POST(req("/api/admin/clients", "POST", { action: "pause", shopId: SHOP }));
  assert.equal(db.admin_activity.at(-1).action, "Paused");
  const r = await json(await activity.GET(req(`/api/admin/activity?target=${SHOP}`)));
  assert.equal(r.json.items.length, 2);
});
