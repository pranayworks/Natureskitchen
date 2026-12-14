// Plan features: Chai gets core only; Busy shop gets item options, printing, WhatsApp summary and extra reports.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { db, resetDb, fakeUsers, missingCols } from "./fakeDb.mjs";

process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-key-1234567890";
process.env.PLATFORM_ADMIN_IDS = "admin-id-1";
process.env.NEXT_PUBLIC_SITE_URL = "https://paytoken.test";
const clients = await import("../../app/api/admin/clients/route.js");
const plansApi = await import("../../app/api/admin/plans/route.js");
const orders = await import("../../app/api/orders/route.js");
const menu = await import("../../app/api/shops/[shopId]/menu/route.js");
const { hasFeature, cleanFeatures } = await import("../../lib/features.js");
const { priceOrder } = await import("../../lib/order.js");

let ip = 700;
beforeEach(() => {
  resetDb();
  ip += 1;
  fakeUsers["admin-token"] = { id: "admin-id-1", email: "pranay@paytoken.test" };
  db.plans.push(
    { id: "aaaaaaaa-1111-4111-8111-000000000001", key: "chai", name: "Chai", monthly_price: 299, yearly_price: 2990, unlocks: [], active: true, show_on_website: true, sort: 1 },
    { id: "aaaaaaaa-1111-4111-8111-000000000002", key: "busy", name: "Busy shop", monthly_price: 499, yearly_price: 4990, unlocks: ["options", "print", "wa_summary", "insights"], active: true, show_on_website: true, sort: 2 },
  );
});
const admin = (mod, body) => mod.POST(new Request("https://x.test/api/admin", {
  method: "POST", headers: { "content-type": "application/json", authorization: "Bearer admin-token" }, body: JSON.stringify(body),
})).then(async (r) => ({ status: r.status, json: await r.json() }));
const newClient = (planKey, extra = {}) => admin(clients, { action: "create", shopName: "Ravi Tea", ownerEmail: `ravi${ip}@example.com`, ownerPhone: "9876543210", planKey, planName: "x", ...extra });

test("feature helpers", () => {
  assert.equal(hasFeature({ features: [] }, "print"), false);
  assert.equal(hasFeature({ features: ["print"] }, "print"), true);
  assert.equal(hasFeature({}, "print"), true, "shops from before plans keep everything");
  assert.deepEqual(cleanFeatures(["print", "hack", "options"]), ["options", "print"]);
  const menuRows = [{ id: "t", name: "Tea", category: "Tea", price: 12, available: true, counter_only: false }];
  assert.deepEqual(priceOrder([{ itemId: "t", qty: 1, notes: ["Less sugar"] }], menuRows).items[0].notes, ["Less sugar"]);
  assert.deepEqual(priceOrder([{ itemId: "t", qty: 1, notes: ["Less sugar"] }], menuRows, { options: false }).items[0].notes, []);
});

test("a Chai client gets core only; a Busy shop client gets everything", async () => {
  assert.equal((await newClient("chai")).status, 200);
  assert.deepEqual(db.shops.at(-1).features, []);
  assert.equal(db.shops.at(-1).plan_key, "chai");
  assert.equal((await newClient("busy")).status, 200);
  assert.deepEqual(db.shops.at(-1).features, ["options", "print", "wa_summary", "insights"]);
  assert.equal((await newClient("", { features: ["print", "made-up"] })).status, 200, "custom plan");
  assert.deepEqual(db.shops.at(-1).features, ["print"]);
  assert.equal((await newClient("gold")).status, 400, "unknown plan refused");
});

test("upgrading a client from Chai to Busy shop unlocks features, and it's logged", async () => {
  await newClient("chai");
  const shop = db.shops.at(-1);
  const r = await admin(clients, { action: "update", shopId: shop.id, planKey: "busy", planName: "Busy shop · Monthly", planAmount: 499 });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.deepEqual(shop.features, ["options", "print", "wa_summary", "insights"]);
  assert.match(db.admin_activity.at(-1).details, /features: core only → Item options, Printed order slips/);
});

test("changing what a plan turns on updates every shop on that plan", async () => {
  await newClient("chai");
  await newClient("chai");
  await newClient("busy");
  const r = await admin(plansApi, { action: "update", id: "aaaaaaaa-1111-4111-8111-000000000001", plan: { name: "Chai", monthly_price: 299, unlocks: ["print"] } });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.equal(r.json.shopsUpdated, 2);
  assert.deepEqual(db.shops.filter((s) => s.plan_key === "chai").map((s) => s.features), [["print"], ["print"]]);
  assert.deepEqual(db.shops.find((s) => s.plan_key === "busy").features, ["options", "print", "wa_summary", "insights"], "other plans untouched");
});

test("a Chai shop can't sneak item options into an order; the menu tells the phone what's on", async () => {
  await newClient("chai");
  const shop = db.shops.at(-1);
  Object.assign(shop, { accepting_orders: true, payment_mode: "test" });
  db.menu_items.push({ id: "tea1", shop_id: shop.id, name: "Tea", category: "Tea", price: 12, available: true, counter_only: false });
  const res = await orders.POST(new Request("https://x.test/api/orders", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": `10.7.0.${ip}` },
    body: JSON.stringify({ shopId: shop.id, lines: [{ itemId: "tea1", qty: 1, notes: ["Less sugar"] }] }) }));
  const j = await res.json();
  assert.equal(res.status, 200, JSON.stringify(j));
  assert.deepEqual(j.items[0].notes, [], "options dropped for a Chai shop");
  const m = await (await menu.GET(new Request(`https://x.test/api/shops/${shop.id}/menu`), { params: Promise.resolve({ shopId: shop.id }) })).json();
  assert.deepEqual(m.shop.features, []);
});

test("before the database update, clients and orders still work with all features", async () => {
  missingCols.add("features"); missingCols.add("plan_key"); missingCols.add("unlocks");
  assert.equal((await newClient("chai")).status, 200);
  const shop = db.shops.at(-1);
  assert.equal(shop.features, undefined);
  const r = await admin(clients, { action: "update", shopId: shop.id, planKey: "busy", planAmount: 499 });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.equal(hasFeature(shop, "options"), true);
});
