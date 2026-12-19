// Subscription plans: managed in the admin panel, shown on the website, chosen in the demo form.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { db, resetDb, fakeUsers, missingCols } from "./fakeDb.mjs";

process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-key-1234567890";
process.env.PLATFORM_ADMIN_IDS = "admin-id-1";
const plansApi = await import("../../app/api/admin/plans/route.js");
const leads = await import("../../app/api/leads/route.js");
const { getPlans } = await import("../../lib/plansData.js");

let ip = 500;
beforeEach(() => {
  resetDb();
  ip += 1;
  fakeUsers["admin-token"] = { id: "admin-id-1", email: "pranay@paytoken.test" };
  fakeUsers["shop-token"] = { id: "owner-9", email: "shop@example.com" };
});
const call = (method, body, token = "admin-token") => plansApi[method](new Request("https://x.test/api/admin/plans", {
  method, headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined,
})).then(async (r) => ({ status: r.status, json: await r.json() }));
const lead = (body) => leads.POST(new Request("https://x.test/api/leads", {
  method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": `10.5.0.${ip}` }, body: JSON.stringify(body),
})).then(async (r) => ({ status: r.status, json: await r.json() }));
const demo = { name: "Ravi", phone: "9876543210", shopName: "Ravi Tea", shopType: "Tea / coffee stall" };

test("only the team can see or change plans", async () => {
  assert.equal((await call("GET", null, "shop-token")).status, 403);
  assert.equal((await call("POST", { action: "create", plan: { name: "Hack", monthly_price: 1 } }, null)).status, 403);
  assert.equal(db.plans.length, 0);
});

test("create, edit prices, hide from website, archive; every change is logged", async () => {
  let r = await call("POST", { action: "create", plan: { name: "Chai", tagline: "Tea stalls", monthly_price: 299, yearly_price: 2990, setup_fee: 999, features: "UPI orders\nTokens" } });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  const id = r.json.id;
  assert.equal(db.plans[0].key, "chai");
  assert.deepEqual(db.plans[0].features, ["UPI orders", "Tokens"]);
  assert.equal((await call("POST", { action: "create", plan: { name: "Chai" } })).status, 200, "fake db has no unique check; real db refuses duplicates");

  r = await call("POST", { action: "update", id, plan: { name: "Chai", monthly_price: 349, yearly_price: "", setup_fee: 0, show_on_website: false } });
  assert.equal(r.status, 200);
  const p = db.plans.find((x) => x.id === id);
  assert.equal(p.monthly_price, 349);
  assert.equal(p.yearly_price, null, "empty price = price on request");
  assert.equal(p.setup_fee, 0);
  assert.match(db.admin_activity.at(-1).details, /monthly ₹299 → ₹349/);
  assert.match(db.admin_activity.at(-1).details, /hidden from website/);

  let site = await getPlans({ website: true });
  assert.ok(!site.plans.some((x) => x.id === id), "hidden plans are not on the website");
  await call("POST", { action: "update", id, plan: { name: "Chai", monthly_price: 349, show_on_website: true } });
  site = await getPlans({ website: true });
  assert.ok(site.plans.some((x) => x.id === id));
  await call("POST", { action: "archive", id });
  site = await getPlans({ website: true });
  assert.ok(!site.plans.some((x) => x.id === id), "archived plans leave the website");
  assert.equal((await call("POST", { action: "update", id, plan: { name: "Chai", monthly_price: -5 } })).status, 400);
});

test("before the database update, the website and admin still get the starting plans", async () => {
  missingCols.add("key");
  const r = await call("GET");
  assert.equal(r.status, 200);
  assert.equal(r.json.fromDatabase, false);
  assert.deepEqual(r.json.plans.map((p) => p.key), ["chai", "busy", "pro", "founding"]);
  const site = await getPlans({ website: true });
  assert.deepEqual(site.plans.map((p) => p.key), ["chai", "busy", "pro"], "the founding offer is hidden from the website by default");
});

test("a plan chosen on the website is saved with the demo request; fake plans are ignored", async () => {
  await call("POST", { action: "create", plan: { name: "Busy shop", monthly_price: 499, yearly_price: 4990 } });
  let r = await lead({ ...demo, plan: "busy-shop", cycle: "yearly" });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.equal(db.leads.at(-1).plan_key, "busy-shop");
  assert.equal(db.leads.at(-1).billing_cycle, "yearly");
  r = await lead({ ...demo, phone: "9876543211", plan: "free-forever", cycle: "yearly" });
  assert.equal(r.status, 200);
  assert.equal(db.leads.at(-1).plan_key ?? "", "", "unknown plan is dropped, the lead is still saved");
  missingCols.add("plan_key");
  r = await lead({ ...demo, phone: "9876543212", plan: "busy-shop" });
  assert.equal(r.status, 200, "demo form still works before the database update");
});
