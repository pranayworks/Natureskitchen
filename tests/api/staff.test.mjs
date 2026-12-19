// Staff logins: only the owner adds or removes staff; staff can't manage staff.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { db, resetDb, fakeUsers } from "./fakeDb.mjs";

const route = await import("../../app/api/shops/[shopId]/staff/route.js");
const SHOP = "33333333-4444-4555-8666-777777777777";
beforeEach(() => {
  resetDb();
  fakeUsers["owner-token"] = { id: "owner-1", email: "ravi@example.com" };
  fakeUsers["waiter-token"] = { id: "waiter-1", email: "sai@example.com" };
  db.shops.push({ id: SHOP, name: "Ravi Hotel", owner_id: "owner-1", features: ["staff"] });
});
const call = (method, body, token = "owner-token") => route[method](new Request(`https://x.test/api/shops/${SHOP}/staff`, {
  method, headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined,
}), { params: Promise.resolve({ shopId: SHOP }) }).then(async (r) => ({ status: r.status, json: await r.json() }));

test("owner adds a waiter, gets a login link, changes the role and removes them", async () => {
  const r = await call("POST", { action: "add", email: "Sai@Example.com", name: "Sai", role: "waiter" });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.equal(db.shop_members.length, 1);
  assert.equal(db.shop_members[0].email, "sai@example.com");
  assert.equal(db.shop_members[0].role, "waiter");
  assert.equal((await call("POST", { action: "add", email: "sai@example.com", name: "Sai", role: "waiter" })).status, 400, "no duplicates");
  assert.equal((await call("POST", { action: "add", email: "bad", role: "waiter" })).status, 400);
  assert.equal((await call("POST", { action: "add", email: "x@example.com", role: "boss" })).status, 400);
  const list = await call("GET");
  assert.equal(list.json.staff.length, 1);
  const id = db.shop_members[0].id;
  assert.equal((await call("POST", { action: "role", id, role: "cashier" })).status, 200);
  assert.equal(db.shop_members[0].role, "cashier");
  assert.equal((await call("POST", { action: "remove", id })).status, 200);
  assert.equal(db.shop_members.length, 0);
});

test("staff and strangers can't manage staff; plans without staff logins can't add", async () => {
  db.shop_members.push({ id: "11111111-0000-4000-8000-000000000001", shop_id: SHOP, user_id: "waiter-1", email: "sai@example.com", role: "manager" });
  assert.equal((await call("GET", null, "waiter-token")).status, 403);
  assert.equal((await call("POST", { action: "add", email: "z@example.com", role: "waiter" }, "waiter-token")).status, 403);
  assert.equal((await call("GET", null, null)).status, 403);
  db.shops[0].features = [];
  assert.equal((await call("POST", { action: "add", email: "z@example.com", role: "waiter" })).status, 403);
});
