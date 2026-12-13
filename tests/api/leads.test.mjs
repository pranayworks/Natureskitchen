// Tests for the "Book a free demo" form and the private leads list.
// Run: node --import ./tests/api/register.mjs --test tests/api/leads.test.mjs
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { db, resetDb, fakeUsers } from "./fakeDb.mjs";

process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-key-1234567890";
process.env.PLATFORM_ADMIN_IDS = "admin-id-1";
const leads = await import("../../app/api/leads/route.js");
let ip = 100;

beforeEach(() => {
  resetDb();
  ip += 1;
  fakeUsers["admin-token"] = { id: "admin-id-1", email: "boss@example.com" };
  fakeUsers["shop-token"] = { id: "shop-owner-2", email: "boss@example.com" }; // same email, different account
});

const call = async (method, body, token) => {
  const headers = { "content-type": "application/json", "x-forwarded-for": `10.1.0.${ip}` };
  if (token) headers.authorization = `Bearer ${token}`;
  const res = await leads[method](new Request("https://example.test/api/leads", { method, headers, body: body ? JSON.stringify(body) : undefined }));
  return { status: res.status, json: await res.json().catch(() => null) };
};
const good = { name: "Ravi", phone: "9876543210", shopName: "Ravi Tea Point", shopType: "Tea / coffee stall", area: "Ameerpet" };

test("a real demo request is saved, cleaned", async () => {
  const r = await call("POST", { ...good, message: "<script>x</script> 200 teas/day", shopType: "Hacker" });
  assert.equal(r.status, 200);
  assert.equal(db.leads.length, 1);
  assert.equal(db.leads[0].shop_type, "Other");
  assert.ok(!db.leads[0].message.includes("<"));
});

test("bad phone numbers, empty names and empty shop names are refused", async () => {
  for (const bad of [{ phone: "12345" }, { phone: "0123456789" }, { name: "" }, { shopName: " " }]) {
    assert.equal((await call("POST", { ...good, ...bad })).status, 400, JSON.stringify(bad));
  }
  assert.equal(db.leads.length, 0);
});

test("spam bots filling the hidden field are silently ignored", async () => {
  const r = await call("POST", { ...good, website: "http://spam.example" });
  assert.equal(r.status, 200);
  assert.equal(db.leads.length, 0);
});

test("one device can't flood the form", async () => {
  for (let i = 0; i < 5; i++) assert.equal((await call("POST", good)).status, 200);
  assert.equal((await call("POST", good)).status, 429);
});

test("only the platform admin account can read or change leads", async () => {
  await call("POST", good);
  assert.equal((await call("GET")).status, 403, "no login");
  assert.equal((await call("GET", undefined, "made-up")).status, 403, "fake token");
  assert.equal((await call("GET", undefined, "shop-token")).status, 403, "same email, different account");
  const r = await call("GET", undefined, "admin-token");
  assert.equal(r.status, 200);
  assert.equal(r.json.leads.length, 1);
  assert.ok(!JSON.stringify(r.json).includes("client_hash"));
  assert.equal((await call("PATCH", { id: db.leads[0].id, status: "won" }, "shop-token")).status, 403);
  assert.equal((await call("PATCH", { id: db.leads[0].id, status: "hacked" }, "admin-token")).status, 400);
  assert.equal((await call("PATCH", { id: db.leads[0].id, status: "won" }, "admin-token")).status, 200);
  assert.equal(db.leads[0].status, "won");
});
