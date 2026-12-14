// The site must keep working if new code is deployed before the database update is run.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { db, resetDb, fakeUsers, missingCols } from "./fakeDb.mjs";

process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-key-1234567890";
process.env.PLATFORM_ADMIN_IDS = "admin-id-1";
process.env.NEXT_PUBLIC_SITE_URL = "https://paytoken.test";
const clients = await import("../../app/api/admin/clients/route.js");
const renewals = await import("../../app/api/admin/renewals/route.js");
const overview = await import("../../app/api/admin/overview/route.js");
const orders = await import("../../app/api/orders/route.js");
const status = await import("../../app/api/orders/[orderId]/route.js");
const testPay = await import("../../app/api/orders/[orderId]/test-pay/route.js");
const menu = await import("../../app/api/shops/[shopId]/menu/route.js");

const SHOP = "aaaaaaaa-0000-4000-8000-0000000000c1";
let ip = 300;
beforeEach(() => {
  resetDb();
  ip += 1;
  // Exactly what the user's database lacks before 013 + 014 are run.
  for (const c of ["allow_cash", "cash_received_at", "renewal_reminded_for", "renewal_reminded_at", "renewal_reminded_by", "invoice_seq", "period_from", "period_to"]) missingCols.add(c);
  fakeUsers["admin-token"] = { id: "admin-id-1", email: "pranay@paytoken.test" };
  db.shops.push({ id: SHOP, name: "Demo Tea", area: "", owner_id: "o1", payment_mode: "test", accepting_orders: true, plan_amount: 499, paid_until: "2026-12-15", created_at: new Date().toISOString() });
  db.menu_items.push({ id: "tea", shop_id: SHOP, name: "Tea", category: "Tea", price: 12, available: true, counter_only: false });
});
const admin = (mod, method, url, body) => mod[method](new Request(`https://x.test${url}`, {
  method, headers: { "content-type": "application/json", authorization: "Bearer admin-token" }, body: body ? JSON.stringify(body) : undefined,
})).then(async (r) => ({ status: r.status, json: await r.json() }));
const pub = (mod, method, url, body, params = {}) => mod[method](new Request(`https://x.test${url}`, {
  method, headers: { "content-type": "application/json", "x-forwarded-for": `10.9.0.${ip}` }, body: body ? JSON.stringify(body) : undefined,
}), { params: Promise.resolve(params) }).then(async (r) => ({ status: r.status, json: await r.json() }));

test("admin: Clients, popup and Overview still load; payments still save", async () => {
  const c = await admin(clients, "GET", "/api/admin/clients");
  assert.equal(c.status, 200, JSON.stringify(c.json));
  assert.equal(c.json.clients.length, 1);
  assert.equal((await admin(renewals, "GET", "/api/admin/renewals")).status, 200);
  const o = await admin(overview, "GET", "/api/admin/overview");
  assert.equal(o.json.clients.total, 1);
  const p = await admin(clients, "POST", "/api/admin/clients", { action: "payment", shopId: SHOP, amount: 499, months: 1 });
  assert.equal(p.status, 200, JSON.stringify(p.json));
  assert.equal(db.client_payments.length, 1);
  const r = await admin(clients, "POST", "/api/admin/clients", { action: "reminded", shopId: SHOP });
  assert.match(r.json.error, /database update/);
});

test("customers: menu loads without the cash option, UPI/test ordering and the token page work", async () => {
  const m = await pub(menu, "GET", `/api/shops/${SHOP}/menu`, null, { shopId: SHOP });
  assert.equal(m.status, 200);
  assert.equal(m.json.shop.allow_cash, false);
  const o = await pub(orders, "POST", "/api/orders", { shopId: SHOP, lines: [{ itemId: "tea", qty: 1 }] });
  assert.equal(o.status, 200, JSON.stringify(o.json));
  assert.equal((await pub(testPay, "POST", `/api/orders/${o.json.orderId}/test-pay`, { code: o.json.code }, { orderId: o.json.orderId })).status, 200);
  const s = await pub(status, "GET", `/api/orders/${o.json.orderId}?c=${o.json.code}`, null, { orderId: o.json.orderId });
  assert.equal(s.status, 200);
  assert.ok(s.json.token >= 1);
  const cash = await pub(orders, "POST", "/api/orders", { shopId: SHOP, pay: "cash", lines: [{ itemId: "tea", qty: 1 }] });
  assert.equal(cash.json.code, "noCash", "cash waits for the database update instead of failing");
});

// The owner's real situation (Dec 2026): 012-014 run, 015-017 (billing cycle, plans, plan features) not yet.
// Cash must still show and work: only the missing columns may be dropped, not allow_cash with them.
test("cash still works when only the plan-features update is missing", async () => {
  missingCols.clear();
  for (const c of ["features", "plan_key", "billing_cycle", "kind", "unlocks"]) missingCols.add(c);
  db.shops[0].allow_cash = true;
  const m = await pub(menu, "GET", `/api/shops/${SHOP}/menu`, null, { shopId: SHOP });
  assert.equal(m.status, 200);
  assert.equal(m.json.shop.allow_cash, true, "cash option shows");
  const cash = await pub(orders, "POST", "/api/orders", { shopId: SHOP, pay: "cash", lines: [{ itemId: "tea", qty: 1 }] });
  assert.equal(cash.status, 200, JSON.stringify(cash.json));
  assert.equal(cash.json.mode, "cash");
  db.shops[0].allow_cash = false;
  const off = await pub(menu, "GET", `/api/shops/${SHOP}/menu`, null, { shopId: SHOP });
  assert.equal(off.json.shop.allow_cash, false, "owner switched cash off → hidden");
});
