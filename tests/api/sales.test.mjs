// Team console: field visits, marketing log and the overview numbers.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { db, resetDb, fakeUsers } from "./fakeDb.mjs";

process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-key-1234567890";
process.env.PLATFORM_ADMIN_IDS = "admin-id-1";
const sales = await import("../../app/api/admin/sales/route.js");
const marketing = await import("../../app/api/admin/marketing/route.js");
const overview = await import("../../app/api/admin/overview/route.js");
const { indiaToday } = await import("../../lib/dates.js");

beforeEach(() => {
  resetDb();
  fakeUsers["admin-token"] = { id: "admin-id-1" };
  fakeUsers["shop-token"] = { id: "shop-owner-2" };
});
const call = (mod, method, body, token = "admin-token") => mod[method](new Request("https://x.test/api", {
  method, headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined,
})).then(async (r) => ({ status: r.status, json: await r.json() }));

test("only the Paytoken team can use field visits, marketing and the overview", async () => {
  for (const mod of [sales, marketing, overview]) {
    assert.equal((await call(mod, "GET", null, "shop-token")).status, 403);
    assert.equal((await call(mod, "GET", null, null)).status, 403);
  }
  assert.equal((await call(sales, "POST", { action: "create", shopName: "X Tea" }, "shop-token")).status, 403);
  assert.equal(db.prospects.length, 0);
});

test("add a shop to visit, log visits, follow-ups and status changes", async () => {
  const r = await call(sales, "POST", { action: "create", shopName: "Ravi Tea", ownerName: "Ravi", phone: "9876543210", area: "Ameerpet", expectedValue: 499, nextFollowUp: "2099-01-02" });
  assert.equal(r.status, 200);
  const p = db.prospects[0];
  assert.equal(p.shop_name, "Ravi Tea");
  assert.equal(p.next_follow_up, "2099-01-02");
  // first visit: status moves from "to visit" to "visited" by itself
  db.prospects[0].status = "to_visit"; db.prospects[0].visit_count = 0;
  assert.equal((await call(sales, "POST", { action: "logVisit", id: p.id, note: "Showed demo" })).status, 200);
  assert.equal(db.prospects[0].status, "visited");
  assert.equal(db.prospects[0].visit_count, 1);
  assert.equal(db.prospect_visits.length, 1);
  await call(sales, "POST", { action: "logVisit", id: p.id, status: "interested", nextFollowUp: "2099-02-01" });
  assert.equal(db.prospects[0].visit_count, 2);
  assert.equal(db.prospects[0].status, "interested");
  assert.equal(db.prospects[0].next_follow_up, "2099-02-01");
  const list = await call(sales, "GET");
  assert.equal(list.json.visits.length, 2);
});

test("bad visit details are refused", async () => {
  assert.equal((await call(sales, "POST", { action: "create", shopName: "" })).status, 400);
  assert.equal((await call(sales, "POST", { action: "create", shopName: "Tea", phone: "123" })).status, 400);
  assert.equal((await call(sales, "POST", { action: "create", shopName: "Tea", status: "hacked" })).status, 400);
  assert.equal((await call(sales, "POST", { action: "create", shopName: "Tea", nextFollowUp: "tomorrow" })).status, 400);
  assert.equal((await call(sales, "POST", { action: "setTarget", key: "evil", value: 5 })).status, 400);
  assert.equal(db.prospects.length, 0);
});

test("weekly visit target is saved", async () => {
  assert.equal((await call(sales, "POST", { action: "setTarget", key: "visits_per_week", value: 25 })).status, 200);
  assert.equal(db.admin_settings.find((s) => s.key === "visits_per_week").value, "25");
});

test("marketing activities: logged, validated, edited and deleted", async () => {
  assert.equal((await call(marketing, "POST", { channel: "flyer", title: "200 flyers at Ameerpet", cost: 600, reach: 200, leads: 3 })).status, 200);
  assert.equal(db.marketing_activities[0].cost, 600);
  assert.equal((await call(marketing, "POST", { channel: "tv", title: "TV ad" })).status, 400, "unknown channel");
  assert.equal((await call(marketing, "POST", { channel: "flyer", title: "x" })).status, 400, "title too short");
  assert.equal((await call(marketing, "POST", { channel: "flyer", title: "Flyers", cost: -5 })).status, 400);
  const id = db.marketing_activities[0].id;
  assert.equal((await call(marketing, "POST", { action: "update", id, channel: "flyer", title: "200 flyers", cost: 700, reach: 200, leads: 4 })).status, 200);
  assert.equal(db.marketing_activities[0].leads, 4);
  assert.equal((await call(marketing, "POST", { action: "delete", id })).status, 200);
  assert.equal(db.marketing_activities.length, 0);
});

test("overview adds up clients, visits this week, follow-ups and marketing", async () => {
  const today = indiaToday();
  db.shops.push(
    { id: "s1", name: "A", suspended: false, paid_until: "2099-01-01", plan_amount: 499 },
    { id: "s2", name: "B", suspended: false, paid_until: "2020-01-01", plan_amount: 499 },
    { id: "s3", name: "C", suspended: true, paid_until: "2099-01-01", plan_amount: 299 },
  );
  db.prospects.push({ id: "p1", shop_name: "Late", status: "interested", next_follow_up: "2020-01-01", expected_value: 499 }, { id: "p2", shop_name: "Won", status: "won", next_follow_up: "2020-01-01" });
  db.prospect_visits.push({ visited_on: today }, { visited_on: today });
  db.marketing_activities.push({ done_on: today, cost: 600, leads: 3 });
  db.admin_settings.push({ key: "visits_per_week", value: "20" });
  const r = await call(overview, "GET");
  assert.equal(r.status, 200);
  assert.equal(r.json.clients.active, 1);
  assert.equal(r.json.clients.overdue, 1);
  assert.equal(r.json.clients.paused, 1);
  assert.equal(r.json.clients.planValue, 499);
  assert.equal(r.json.visits.thisWeek, 2);
  assert.equal(r.json.visits.target, 20);
  assert.deepEqual(r.json.visits.dueToday.map((p) => p.id), ["p1"], "won shops never show as due");
  assert.equal(r.json.visits.pipelineValue, 499);
  assert.equal(r.json.marketing.spendThisMonth, 600);
});
