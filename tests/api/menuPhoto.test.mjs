// Food photos: owner or manager uploads a real image for their own item; others can't.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { db, resetDb, fakeUsers, fakeStorage } from "./fakeDb.mjs";

const route = await import("../../app/api/shops/[shopId]/menu-photo/route.js");
const SHOP = "44444444-5555-4666-8777-888888888888";
const ITEM = "44444444-5555-4666-8777-000000000001";
const OTHER = "44444444-5555-4666-8777-000000000002";
const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(500, 1)]);
beforeEach(() => {
  resetDb();
  fakeUsers["owner-token"] = { id: "owner-1", email: "ravi@example.com" };
  fakeUsers["waiter-token"] = { id: "waiter-1", email: "sai@example.com" };
  db.shops.push({ id: SHOP, name: "Ravi Hotel", owner_id: "owner-1" }, { id: "55555555-5555-4555-8555-555555555555", name: "Other", owner_id: "x" });
  db.menu_items.push({ id: ITEM, shop_id: SHOP, name: "Biryani", photo_url: null }, { id: OTHER, shop_id: "55555555-5555-4555-8555-555555555555", name: "Dosa", photo_url: null });
  db.shop_members.push({ id: "m1", shop_id: SHOP, user_id: "waiter-1", role: "waiter" });
});
const call = (method, item, body, token = "owner-token") => route[method](new Request(`https://x.test/api/shops/${SHOP}/menu-photo?item=${item}`, {
  method, body, headers: { "content-type": "image/jpeg", ...(token ? { authorization: `Bearer ${token}` } : {}) },
}), { params: Promise.resolve({ shopId: SHOP }) }).then(async (r) => ({ status: r.status, json: await r.json() }));

test("owner adds, changes and removes a food photo; the old file is deleted", async () => {
  const r = await call("POST", ITEM, JPG);
  assert.equal(r.status, 200, JSON.stringify(r.json));
  const first = db.menu_items[0].photo_url;
  assert.match(first, /menu-photos\/44444444-5555-4666-8777-888888888888\/44444444-5555-4666-8777-000000000001-[0-9a-f]+\.jpg$/);
  assert.equal(Object.keys(fakeStorage).filter((k) => k.startsWith("menu-photos/")).length, 1);
  await call("POST", ITEM, JPG);
  assert.notEqual(db.menu_items[0].photo_url, first);
  assert.equal(Object.keys(fakeStorage).filter((k) => k.startsWith("menu-photos/")).length, 1, "old photo removed");
  // the small copy for the menu list sits next to the photo, as <photo>-t.jpg
  assert.equal((await call("POST", ITEM + "&thumb=1", JPG)).status, 200);
  const keys = () => Object.keys(fakeStorage).filter((k) => k.startsWith("menu-photos/"));
  assert.ok(keys().some((k) => k.endsWith("-t.jpg")), "thumb saved");
  assert.equal((await call("POST", ITEM + "&thumb=1", Buffer.alloc(200 * 1024, 0xff))).status, 413, "thumb max 100 KB");
  assert.equal((await call("DELETE", ITEM)).status, 200);
  assert.equal(db.menu_items[0].photo_url, null);
  assert.equal(Object.keys(fakeStorage).filter((k) => k.startsWith("menu-photos/")).length, 0, "photo and its small copy both removed");
});

test("the small copy needs a photo first", async () => {
  assert.equal((await call("POST", ITEM + "&thumb=1", JPG)).status, 400);
});

test("only real images, only your own items, only owner or manager", async () => {
  assert.equal((await call("POST", ITEM, Buffer.from("<script>alert(1)</script>"))).status, 400);
  assert.equal((await call("POST", ITEM, Buffer.alloc(1024 * 1024 + 10, 0xff))).status, 413);
  assert.equal((await call("POST", OTHER, JPG)).status, 404, "another shop's item");
  assert.equal((await call("POST", ITEM, JPG, "waiter-token")).status, 403);
  assert.equal((await call("POST", ITEM, JPG, null)).status, 403);
  assert.equal((await call("POST", "not-an-id", JPG)).status, 400);
  assert.equal(db.menu_items[0].photo_url, null);
});
