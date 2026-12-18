// AutoPay for the Paytoken plan fee: admin makes the link, owner approves, Cashfree charges, Paytoken records it.
import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { db, resetDb, fakeUsers, authUsers } from "./fakeDb.mjs";

process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-key-1234567890";
process.env.PLATFORM_ADMIN_IDS = "admin-id-1";
process.env.NEXT_PUBLIC_SITE_URL = "https://paytoken.test";
process.env.CRON_SECRET = "cron-secret-123456";
const clients = await import("../../app/api/admin/clients/route.js");
const hook = await import("../../app/api/cashfree/subscription-webhook/route.js");
const link = await import("../../app/api/autopay/[shopId]/route.js");
const renewals = await import("../../app/api/admin/renewals/route.js");
const { indiaToday, addMonths, addDays } = await import("../../lib/dates.js");
const { subscriptionIdFor, shopIdFromSubscription } = await import("../../lib/cashfree.js");

const SHOP = "aaaaaaaa-0000-4000-8000-0000000000b1";
const today = indiaToday();
const realFetch = globalThis.fetch;
let calls;
let subStatus;

beforeEach(() => {
  resetDb();
  calls = [];
  subStatus = "INITIALIZED";
  process.env.CASHFREE_CLIENT_ID = "cf-id";
  process.env.CASHFREE_CLIENT_SECRET = "cf-secret-xyz";
  fakeUsers["admin-token"] = { id: "admin-id-1", email: "pranay@paytoken.test" };
  authUsers.push({ id: "owner-1", email: "ravi@example.com" });
  db.shops.push({ id: SHOP, name: "Ravi Tea", owner_id: "owner-1", owner_phone: "9876543210", plan_name: "Chai · Monthly", plan_amount: 299, billing_cycle: "monthly",
    paid_until: addDays(today, 10), suspended: false, payment_mode: "test", created_at: new Date().toISOString(),
    autopay_subscription_id: "", autopay_session_id: "", autopay_key: "", autopay_status: "NONE", autopay_amount: null, autopay_next_date: null, autopay_note: "", autopay_updated_at: null });
  // Fake Cashfree Subscriptions API.
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url);
    calls.push({ url: u, method: init.method || "GET", body: init.body ? JSON.parse(init.body) : null, headers: init.headers });
    if (u.endsWith("/pg/subscriptions") && init.method === "POST") return Response.json({ subscription_session_id: "sub_session_abc", subscription_status: "INITIALIZED" });
    if (/\/pg\/subscriptions\/[^/]+\/manage$/.test(u)) return Response.json({ subscription_status: "CANCELLED" });
    if (/\/pg\/subscriptions\/[^/]+$/.test(u)) return Response.json({ subscription_status: subStatus, next_schedule_date: `${addDays(today, 10)}T10:00:00+05:30` });
    return new Response("{}", { status: 404 });
  };
});
afterEach(() => { globalThis.fetch = realFetch; });

const req = (url, method = "GET", body, token = "admin-token") => new Request(`https://x.test${url}`, {
  method, headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined,
});
const json = async (r) => ({ status: r.status, json: await r.json() });
const signed = (payload, secret = "cf-secret-xyz") => {
  const raw = JSON.stringify(payload);
  const ts = String(Date.now());
  const sig = createHmac("sha256", secret).update(ts + raw).digest("base64");
  return new Request("https://x.test/api/cashfree/subscription-webhook", { method: "POST", headers: { "x-webhook-timestamp": ts, "x-webhook-signature": sig }, body: raw });
};
const start = () => clients.POST(req("/api/admin/clients", "POST", { action: "autopayStart", shopId: SHOP })).then(json);

test("subscription ids map back to the shop", () => {
  const id = subscriptionIdFor(SHOP, 1765000000000);
  assert.match(id, /^PTS_[0-9a-f]{32}_/);
  assert.equal(shopIdFromSubscription(id), SHOP);
  assert.equal(shopIdFromSubscription("NK123"), null);
});

test("admin sets up AutoPay: Cashfree gets a monthly plan that first charges when the plan runs out", async () => {
  const r = await start();
  assert.equal(r.status, 200, JSON.stringify(r.json));
  const shop = db.shops[0];
  assert.equal(shop.autopay_status, "LINK_SENT");
  assert.equal(shop.autopay_amount, 299);
  assert.equal(shop.autopay_next_date, addDays(today, 10));
  assert.match(r.json.link, new RegExp(`^https://paytoken.test/autopay/${SHOP}\\?k=[0-9a-f]{36}$`));
  const body = calls[0].body;
  assert.equal(body.plan_details.plan_type, "PERIODIC");
  assert.equal(body.plan_details.plan_amount, 299);
  assert.equal(body.plan_details.plan_interval_type, "MONTH");
  assert.equal(body.customer_details.customer_email, "ravi@example.com");
  assert.equal(body.customer_details.customer_phone, "9876543210");
  assert.equal(body.subscription_first_charge_time, `${addDays(today, 10)}T10:00:00+05:30`);
  assert.equal(body.authorization_details.authorization_amount_refund, true);
  assert.equal(db.admin_activity.at(-1).action, "Made AutoPay link");
});

test("AutoPay needs a plan price, a phone and Cashfree keys", async () => {
  db.shops[0].plan_amount = 0;
  assert.match((await start()).json.error, /plan price/);
  db.shops[0].plan_amount = 299; db.shops[0].owner_phone = "";
  assert.match((await start()).json.error, /WhatsApp number/);
  db.shops[0].owner_phone = "9876543210"; globalThis.cashfreeOff = true;
  assert.match((await start()).json.error, /Cashfree isn't connected/);
  globalThis.cashfreeOff = false;
});

test("an expired plan gets its first charge 2 days out (bank pre-debit notice), never in the past", async () => {
  db.shops[0].paid_until = addDays(today, -5);
  await start();
  assert.equal(db.shops[0].autopay_next_date, addDays(today, 2));
});

test("owner's link page: right key shows the plan and the checkout session; wrong key shows nothing", async () => {
  const { json: made } = await start();
  const k = new URL(made.link).searchParams.get("k");
  const ok = await json(await link.GET(new Request(`https://x.test/api/autopay/${SHOP}?k=${k}`), { params: Promise.resolve({ shopId: SHOP }) }));
  assert.equal(ok.status, 200);
  assert.equal(ok.json.amount, 299);
  assert.equal(ok.json.sessionId, "sub_session_abc");
  assert.equal(ok.json.shopName, "Ravi Tea");
  const bad = await link.GET(new Request(`https://x.test/api/autopay/${SHOP}?k=${"0".repeat(36)}`), { params: Promise.resolve({ shopId: SHOP }) });
  assert.equal(bad.status, 404);
  // After approving, the page asks the server, which asks Cashfree (the browser is never trusted).
  subStatus = "ACTIVE";
  const back = await json(await link.POST(new Request(`https://x.test/api/autopay/${SHOP}`, { method: "POST", body: JSON.stringify({ k }) }), { params: Promise.resolve({ shopId: SHOP }) }));
  assert.equal(back.json.status, "ACTIVE");
  assert.equal(back.json.sessionId, "", "no checkout session once it's on");
  assert.equal(db.shops[0].autopay_status, "ACTIVE");
});

test("webhook: approval, then a monthly charge is recorded once, extends the plan and un-pauses the shop", async () => {
  await start();
  const subId = db.shops[0].autopay_subscription_id;
  db.shops[0].suspended = true;
  let r = await hook.POST(signed({ type: "SUBSCRIPTION_AUTH_STATUS", data: { subscription_id: subId, payment_type: "AUTH", payment_status: "SUCCESS" } }));
  assert.equal(r.status, 200);
  assert.equal(db.shops[0].autopay_status, "ACTIVE");
  const charge = { type: "SUBSCRIPTION_PAYMENT_SUCCESS", data: { subscription_id: subId, cf_payment_id: 998877, payment_type: "CHARGE", payment_status: "SUCCESS", payment_amount: 299 } };
  r = await hook.POST(signed(charge));
  assert.equal(r.status, 200);
  assert.equal(db.client_payments.length, 1);
  const p = db.client_payments[0];
  assert.equal(p.amount, 299);
  assert.equal(p.method, "AutoPay");
  assert.equal(p.kind, "plan");
  assert.equal(p.period_from, addDays(today, 10));
  assert.equal(p.period_to, addMonths(addDays(today, 10), 1));
  assert.equal(db.shops[0].paid_until, addMonths(addDays(today, 10), 1));
  assert.equal(db.shops[0].suspended, false);
  // Cashfree retries the same webhook: not recorded twice.
  await hook.POST(signed(charge));
  assert.equal(db.client_payments.length, 1);
  assert.ok(db.admin_activity.some((a) => a.action === "AutoPay payment" && a.actor_email === "System"));
});

test("webhook: a failed charge is flagged; forged or old-link webhooks change nothing", async () => {
  await start();
  const subId = db.shops[0].autopay_subscription_id;
  await hook.POST(signed({ type: "SUBSCRIPTION_PAYMENT_FAILED", data: { subscription_id: subId, payment_type: "CHARGE", payment_status: "FAILED", failure_details: { failure_reason: "Insufficient Funds" } } }));
  assert.equal(db.shops[0].autopay_status, "PAYMENT_FAILED");
  assert.equal(db.shops[0].autopay_note, "Insufficient Funds");
  // Wrong signature.
  const forged = await hook.POST(signed({ type: "SUBSCRIPTION_PAYMENT_SUCCESS", data: { subscription_id: subId, cf_payment_id: 1, payment_type: "CHARGE", payment_amount: 299 } }, "not-the-secret"));
  assert.equal(forged.status, 401);
  // A replaced (old) subscription id for the same shop.
  await hook.POST(signed({ type: "SUBSCRIPTION_PAYMENT_SUCCESS", data: { subscription_id: subscriptionIdFor(SHOP, 1), cf_payment_id: 2, payment_type: "CHARGE", payment_amount: 299 } }));
  assert.equal(db.client_payments.length, 0);
});

test("shops on AutoPay don't show in the 'please pay' renewal popup until the plan actually runs out", async () => {
  db.shops[0].paid_until = addDays(today, 2);
  let r = await json(await renewals.GET(req("/api/admin/renewals")));
  assert.equal(r.json.clients.length, 1);
  db.shops[0].autopay_status = "ACTIVE";
  r = await json(await renewals.GET(req("/api/admin/renewals")));
  assert.equal(r.json.clients.length, 0);
  db.shops[0].paid_until = addDays(today, -1); // charge failed and plan ran out: remind again
  r = await json(await renewals.GET(req("/api/admin/renewals")));
  assert.equal(r.json.clients.length, 1);
});

test("cancel AutoPay; and AutoPay buttons wait for the database update instead of failing", async () => {
  await start();
  const c = await json(await clients.POST(req("/api/admin/clients", "POST", { action: "autopayCancel", shopId: SHOP })));
  assert.equal(c.status, 200, JSON.stringify(c.json));
  assert.equal(db.shops[0].autopay_status, "CANCELLED");
  assert.ok(calls.some((x) => x.url.endsWith("/manage") && x.body.action === "CANCEL"));
  // Database without the AutoPay update: clients still load, AutoPay asks for the update.
  for (const k of Object.keys(db.shops[0])) if (k.startsWith("autopay_")) delete db.shops[0][k];
  const { missingCols } = await import("./fakeDb.mjs");
  for (const k of ["autopay_subscription_id", "autopay_session_id", "autopay_key", "autopay_status", "autopay_amount", "autopay_next_date", "autopay_note", "autopay_updated_at"]) missingCols.add(k);
  const list = await json(await clients.GET(req("/api/admin/clients")));
  assert.equal(list.status, 200);
  assert.match((await start()).json.error, /database update/);
});

test("the team gets an email the moment AutoPay pays or fails", async () => {
  process.env.RESEND_API_KEY = "re_test"; process.env.LEAD_NOTIFY_EMAIL = "team@paytoken.test";
  try {
    await start();
    const subId = db.shops[0].autopay_subscription_id;
    await hook.POST(signed({ type: "SUBSCRIPTION_PAYMENT_SUCCESS", data: { subscription_id: subId, cf_payment_id: 5551, payment_type: "CHARGE", payment_amount: 299 } }));
    await hook.POST(signed({ type: "SUBSCRIPTION_PAYMENT_FAILED", data: { subscription_id: subId, cf_payment_id: 5552, payment_type: "CHARGE", failure_details: { failure_reason: "Insufficient Funds" } } }));
    const mails = calls.filter((c) => c.url === "https://api.resend.com/emails").map((c) => c.body);
    assert.equal(mails.length, 2);
    assert.match(mails[0].subject, /₹299 received from Ravi Tea/);
    assert.match(mails[1].subject, /AutoPay failed for Ravi Tea/);
    assert.match(mails[1].html, /Insufficient Funds/);
    assert.deepEqual(mails[0].to, ["team@paytoken.test"]);
  } finally { delete process.env.RESEND_API_KEY; delete process.env.LEAD_NOTIFY_EMAIL; }
});
