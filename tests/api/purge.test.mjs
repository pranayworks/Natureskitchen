// Deleting a shop's data from the team console: team only, exact shop name, no active AutoPay.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { db, resetDb, fakeUsers, fakeRpc } from "./fakeDb.mjs";

process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-key-1234567890";
process.env.PLATFORM_ADMIN_IDS = "admin-id-1";
const purge = await import("../../app/api/admin/purge/route.js");
const SHOP = "aaaaaaaa-0000-4000-8000-0000000000b1";
let called = null;
beforeEach(() => {
  resetDb(); called = null;
  fakeUsers["admin-token"] = { id: "admin-id-1", email: "pranay@paytoken.test" };
  fakeUsers["shop-token"] = { id: "owner-1", email: "ravi@example.com" };
  db.shops.push({ id: SHOP, name: "Ravi Tea Point", owner_id: "owner-1", autopay_status: "" });
  fakeRpc.admin_purge_shop = (args) => { called = args; return { data: { orders: 120, items: 30 }, error: null }; };
});
const post = (body, token = "admin-token") => purge.POST(new Request("https://x.test/api/admin/purge", {
  method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${token}` }, body: JSON.stringify(body),
})).then(async (r) => ({ status: r.status, json: await r.json() }));

test("team member deletes a shop's data after typing its name; the shop moves to the team member", async () => {
  const r = await post({ shopId: SHOP, confirm: "ravi tea point" });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.equal(r.json.orders, 120);
  assert.deepEqual(called, { p_shop: SHOP, p_new_owner: "admin-id-1" });
  assert.ok(db.admin_activity.some((a) => a.action === "Deleted shop data"), "logged in History");
});

test("refused: shop owners, a wrong name, or a shop still on AutoPay", async () => {
  assert.equal((await post({ shopId: SHOP, confirm: "Ravi Tea Point" }, "shop-token")).status, 403);
  assert.equal((await post({ shopId: SHOP, confirm: "Ravi" })).status, 400);
  db.shops[0].autopay_status = "ACTIVE";
  assert.equal((await post({ shopId: SHOP, confirm: "Ravi Tea Point" })).status, 409);
  assert.equal(called, null, "nothing deleted");
});
