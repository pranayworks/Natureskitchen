// Table ordering, Call waiter, order for later, and per-shop feature ticks.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { db, resetDb, fakeUsers, missingCols } from "./fakeDb.mjs";

process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-key-1234567890";
process.env.PLATFORM_ADMIN_IDS = "admin-id-1";
const orders = await import("../../app/api/orders/route.js");
const orderGet = await import("../../app/api/orders/[orderId]/route.js");
const waiter = await import("../../app/api/shops/[shopId]/waiter/route.js");
const menu = await import("../../app/api/shops/[shopId]/menu/route.js");
const clients = await import("../../app/api/admin/clients/route.js");
const plansApi = await import("../../app/api/admin/plans/route.js");
const { pickupSlots } = await import("../../lib/schedule.js");

const SHOP = "22222222-3333-4444-8555-666666666666";
let ip = 10;
beforeEach(() => {
  resetDb();
  ip += 1;
  fakeUsers["admin-token"] = { id: "admin-id-1", email: "team@paytoken.test" };
  db.shops.push({ id: SHOP, name: "Ravi Hotel", owner_id: "o1", accepting_orders: true, payment_mode: "test", suspended: false, allow_cash: true,
    features: ["tables", "schedule"], table_count: 6, opens_at: null, closes_at: null, closed_days: [] });
  db.menu_items.push({ id: "idli", shop_id: SHOP, name: "Idli", category: "Tiffin", price: 40, available: true, counter_only: false });
  db.plans.push({ id: "aaaaaaaa-1111-4111-8111-000000000002", key: "busy", name: "Busy shop", monthly_price: 499, unlocks: ["options", "print"], active: true, show_on_website: true, sort: 2 });
});
const place = (body, who = ip) => orders.POST(new Request("https://x.test/api/orders", {
  method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": `10.9.0.${who}` },
  body: JSON.stringify({ shopId: SHOP, lines: [{ itemId: "idli", qty: 2 }], ...body }),
})).then(async (r) => ({ status: r.status, json: await r.json() }));
const call = (body, who = ip) => waiter.POST(new Request(`https://x.test/api/shops/${SHOP}/waiter`, {
  method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": `10.8.0.${who}` }, body: JSON.stringify(body),
}), { params: Promise.resolve({ shopId: SHOP }) }).then(async (r) => ({ status: r.status, json: await r.json() }));
const admin = (mod, body) => mod.POST(new Request("https://x.test/api/admin", {
  method: "POST", headers: { "content-type": "application/json", authorization: "Bearer admin-token" }, body: JSON.stringify(body),
})).then(async (r) => ({ status: r.status, json: await r.json() }));

test("dine-in: every order from Table 4 goes on one running bill, straight to the kitchen, paid at the end", async () => {
  const r = await place({ table: 4 });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.equal(r.json.mode, "table");
  const o1 = db.orders.at(-1);
  assert.equal(o1.table_no, 4);
  assert.equal(o1.payment_mode, "table");
  assert.equal(db.table_sessions.length, 1);
  assert.equal(o1.session_id, db.table_sessions[0].id);
  const r2 = await place({ table: 4, lines: [{ itemId: "idli", qty: 1 }] }, ip + 40);
  assert.equal(r2.json.mode, "table");
  assert.equal(db.orders.at(-1).session_id, o1.session_id, "the second order joins the same table bill");
  assert.equal(db.table_sessions.length, 1);
  const g = await orderGet.GET(new Request(`https://x.test/api/orders/${r2.json.orderId}?c=${r2.json.code}`), { params: Promise.resolve({ orderId: r2.json.orderId }) });
  const gj = await g.json();
  assert.equal(gj.table, 4);
  assert.equal(gj.dineIn, true);
  assert.equal(gj.tableBill.orders, 2);
  assert.equal(gj.tableBill.amount, 120);
  await place({ table: 5 }, ip + 41);
  assert.equal(db.table_sessions.length, 2, "Table 5 gets its own bill");
  db.table_sessions[0].status = "billed";
  await place({ table: 4 }, ip + 42);
  assert.equal(db.table_sessions[0].status, "open", "ordering after the bill reopens it (bill printed again later)");
  db.table_sessions[0].status = "paid";
  const paid = await place({ table: 4 }, ip + 43);
  assert.equal(paid.json.code, "tablePaid", "a paid table must be cleared by staff before new orders");
});

test("daily stock: can't order more than what's left; spice level is kept", async () => {
  db.menu_items.push({ id: "biryani", shop_id: SHOP, name: "Chicken biryani", category: "Biryani", price: 220, available: true, counter_only: false, stock: 2, spice: true });
  const tooMany = await place({ lines: [{ itemId: "biryani", qty: 3 }] });
  assert.equal(tooMany.status, 409);
  assert.match(tooMany.json.error, /Only 2 Chicken biryani left/);
  db.shops[0].features = ["tables", "options"];
  const ok = await place({ lines: [{ itemId: "biryani", qty: 2, notes: ["Extra spicy", "Mild"] }] }, ip + 60);
  assert.equal(ok.status, 200, JSON.stringify(ok.json));
  assert.deepEqual(db.orders.at(-1).items[0].notes, ["Extra spicy"], "one spice level only");
  db.menu_items.at(-1).stock = 0;
  assert.equal((await place({ lines: [{ itemId: "biryani", qty: 1 }] }, ip + 61)).status, 409);
});

test("a table the shop doesn't have is refused; without the feature the order is a normal counter order", async () => {
  assert.equal((await place({ table: 9 })).json.code, "badTable");
  assert.equal((await place({ table: "1; drop" })).json.code, "badTable");
  db.shops[0].features = [];
  const r = await place({ table: 3 });
  assert.equal(r.status, 200);
  assert.equal(db.orders.at(-1).table_no, undefined);
  assert.notEqual(db.orders.at(-1).payment_mode, "table");
});

test("menu tells the phone how many tables the shop has", async () => {
  const m = await (await menu.GET(new Request(`https://x.test/api/shops/${SHOP}/menu`), { params: Promise.resolve({ shopId: SHOP }) })).json();
  assert.equal(m.shop.table_count, 6);
});

test("Call waiter: rings once per table and reason, is limited per phone, and only for real tables", async () => {
  assert.equal((await call({ table: 3, reason: "water" })).status, 200);
  assert.equal(db.waiter_calls.length, 1);
  assert.equal(db.waiter_calls[0].table_no, 3);
  assert.equal(db.waiter_calls[0].reason, "water");
  const again = await call({ table: 3, reason: "water" });
  assert.equal(again.json.again, true);
  assert.equal(db.waiter_calls.length, 1, "a second tap within 2 minutes doesn't ring again");
  assert.equal((await call({ table: 3, reason: "bill" })).status, 200);
  assert.equal((await call({ table: 3, reason: "hack" })).status, 200, "unknown reason becomes 'waiter'");
  assert.equal(db.waiter_calls.at(-1).reason, "waiter");
  assert.equal((await call({ table: 7 })).json.code, "badTable");
  assert.equal((await call({ table: 0 })).status, 400);
  for (const [table, reason] of [[1, "water"], [2, "water"], [4, "water"], [5, "water"], [6, "water"], [1, "bill"]]) {
    assert.equal((await call({ table, reason }, 200)).status, 200);
  }
  assert.equal((await call({ table: 2, reason: "bill" }, 200)).json.code, "tooMany", "one phone: at most 6 calls in 10 minutes");
  db.shops[0].features = ["schedule"];
  assert.equal((await call({ table: 1 })).json.code, "badTable", "no calls without table ordering");
});

test("order for later: a valid time is saved; bad times and shops without the feature are refused", async (t) => {
  const slots = pickupSlots(db.shops[0]);
  if (!slots.length) return t.skip("late night: no later times left today"); // runs fully during the day
  const slot = slots[Math.min(1, slots.length - 1)].toISOString();
  const r = await place({ pickupAt: slot });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.equal(db.orders.at(-1).pickup_at, slot);
  const g = await orderGet.GET(new Request(`https://x.test/api/orders/${r.json.orderId}?c=${r.json.code}`), { params: Promise.resolve({ orderId: r.json.orderId }) });
  assert.equal((await g.json()).pickupAt, slot);
  assert.equal((await place({ pickupAt: new Date(Date.now() + 2 * 60000).toISOString() })).json.code, "badTime");
  assert.equal((await place({ pickupAt: "tomorrow" })).json.code, "badTime");
  db.shops[0].features = ["tables"];
  assert.equal((await place({ pickupAt: slot })).json.code, "noSchedule");
});

test("on my way: arriving in 15 minutes is saved; odd values and shops without the feature are refused", async () => {
  const r = await place({ arriveIn: 15 });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  const mins = (new Date(db.orders.at(-1).pickup_at) - Date.now()) / 60000;
  assert.ok(mins > 14 && mins <= 16, String(mins));
  assert.equal((await place({ arriveIn: 3 })).json.code, "badTime");
  db.shops[0].features = ["tables"];
  assert.equal((await place({ arriveIn: 15 })).json.code, "noSchedule");
});

test("before the database update, table and later orders still go through as normal orders", async () => {
  missingCols.add("table_no"); missingCols.add("pickup_at"); missingCols.add("table_count");
  db.shops[0].features = null;
  const r = await place({ table: 2 });
  assert.equal(r.status, 400, "no tables known yet, so a table QR can't be trusted");
  const ok = await place({});
  assert.equal(ok.status, 200);
});

test("admin: tick extra features for one shop on a plan; plan changes keep those extras", async () => {
  const r = await admin(clients, { action: "create", shopName: "Kumar Tiffins", ownerEmail: "kumar@example.com", ownerPhone: "9876543210", planKey: "busy", planName: "Busy", features: ["options", "print", "tables"] });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  const shop = db.shops.at(-1);
  assert.deepEqual(shop.features, ["options", "print", "tables"]);
  const u = await admin(plansApi, { action: "update", id: "aaaaaaaa-1111-4111-8111-000000000002", plan: { name: "Busy shop", monthly_price: 499, unlocks: ["options", "schedule"] } });
  assert.equal(u.status, 200, JSON.stringify(u.json));
  assert.deepEqual(shop.features, ["options", "tables", "schedule"], "print removed (plan), schedule added (plan), tables kept (shop extra)");
});

test("admin edit: a blank short link is left alone, a bad one is refused, a good one is saved", async () => {
  db.shops[0].slug = "";
  let r = await admin(clients, { action: "update", shopId: SHOP, slug: "", features: ["tables"], planKey: "" });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.deepEqual(db.shops[0].features, ["tables"]);
  assert.equal((await admin(clients, { action: "update", shopId: SHOP, slug: "admin" })).status, 400);
  r = await admin(clients, { action: "update", shopId: SHOP, slug: "ravi-hotel" });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.equal(db.shops[0].slug, "ravi-hotel");
  r = await admin(clients, { action: "update", shopId: SHOP, slug: "", note: "hi" });
  assert.equal(db.shops[0].slug, "ravi-hotel", "blank doesn't wipe an existing short link");
});
