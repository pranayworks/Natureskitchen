// Shop agreement: owners accept it online once; only the shop's own owner can; the team sees who agreed.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { db, resetDb, fakeUsers } from "./fakeDb.mjs";

const route = await import("../../app/api/shops/[shopId]/agreement/route.js");
const clients = await import("../../app/api/admin/clients/route.js");
const { AGREEMENT_VERSION } = await import("../../lib/agreement.js");

const SHOP = "11111111-2222-4333-8444-555555555555";
beforeEach(() => {
  resetDb();
  process.env.PLATFORM_ADMIN_IDS = "admin-id-1";
  fakeUsers["admin-token"] = { id: "admin-id-1", email: "team@paytoken.test" };
  fakeUsers["owner-token"] = { id: "owner-1", email: "ravi@example.com" };
  fakeUsers["other-token"] = { id: "owner-2", email: "other@example.com" };
  db.shops.push({ id: SHOP, name: "Ravi Tea", owner_id: "owner-1", plan_name: "Chai", plan_amount: 499, billing_cycle: "monthly", split_percent: 100, created_at: new Date().toISOString() });
});
const call = (method, body, token = "owner-token") => route[method](new Request(`https://x.test/api/shops/${SHOP}/agreement`, {
  method, headers: { "content-type": "application/json", "user-agent": "TestPhone", ...(token ? { authorization: `Bearer ${token}` } : {}) },
  body: body ? JSON.stringify(body) : undefined,
}), { params: Promise.resolve({ shopId: SHOP }) }).then(async (r) => ({ status: r.status, json: await r.json() }));

test("owner is asked once, agrees with their name, and isn't asked again", async () => {
  let r = await call("GET");
  assert.equal(r.status, 200);
  assert.equal(r.json.needed, true);
  assert.equal((await call("POST", { name: "Ravi Kumar", agree: false, version: AGREEMENT_VERSION })).status, 400);
  assert.equal((await call("POST", { name: "R", agree: true, version: AGREEMENT_VERSION })).status, 400);
  assert.equal((await call("POST", { name: "Ravi Kumar", agree: true, version: "old" })).status, 409);
  r = await call("POST", { name: "Ravi Kumar", agree: true, version: AGREEMENT_VERSION });
  assert.equal(r.status, 200);
  assert.equal(db.agreement_acceptances.length, 1);
  const a = db.agreement_acceptances[0];
  assert.equal(a.signer_name, "Ravi Kumar");
  assert.equal(a.user_id, "owner-1");
  assert.equal(a.plan_summary, "Chai · ₹499 per month");
  assert.equal(a.user_agent, "TestPhone");
  assert.equal((await call("GET")).json.needed, false);
  await call("POST", { name: "Ravi Kumar", agree: true, version: AGREEMENT_VERSION });
  assert.equal(db.agreement_acceptances.length, 1);
  assert.ok(db.admin_activity.some((x) => x.action === "Accepted shop agreement"));
});

test("only the shop's own owner can see or accept it", async () => {
  assert.equal((await call("GET", null, "other-token")).status, 403);
  assert.equal((await call("POST", { name: "Someone", agree: true, version: AGREEMENT_VERSION }, "other-token")).status, 403);
  assert.equal((await call("GET", null, null)).status, 403);
  assert.equal(db.agreement_acceptances.length, 0);
});

test("the team's client list shows who agreed and when", async () => {
  await call("POST", { name: "Ravi Kumar", agree: true, version: AGREEMENT_VERSION });
  const r = await clients.GET(new Request("https://x.test/api/admin/clients", { headers: { authorization: "Bearer admin-token" } }));
  const j = await r.json();
  assert.equal(j.agreementVersion, AGREEMENT_VERSION);
  assert.equal(j.clients[0].agreement.signer_name, "Ravi Kumar");
});
