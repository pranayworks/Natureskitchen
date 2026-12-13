// Tests for "Refer a shop" and the private testimonials admin.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { db, resetDb, fakeUsers } from "./fakeDb.mjs";

process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-key-1234567890";
process.env.PLATFORM_ADMIN_IDS = "admin-id-1";
delete process.env.RESEND_API_KEY;
const leads = await import("../../app/api/leads/route.js");
const tm = await import("../../app/api/testimonials/route.js");

let ip = 50;
beforeEach(() => {
  resetDb();
  ip += 1;
  fakeUsers["admin-token"] = { id: "admin-id-1" };
  fakeUsers["shop-token"] = { id: "shop-owner-2" };
});
const refer = (body) => leads.POST(new Request("https://x.test/api/leads", {
  method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": `10.9.0.${ip}` }, body: JSON.stringify(body),
}));
const ok = { source: "referral", referrerName: "Suresh", referrerPhone: "9000000001", name: "Ramu", phone: "9876543210", shopName: "Ramu Tea", area: "Kukatpally" };

test("a referral is saved with who referred it", async () => {
  assert.equal((await refer(ok)).status, 200);
  assert.equal(db.leads[0].source, "referral");
  assert.equal(db.leads[0].referrer_name, "Suresh");
  assert.equal(db.leads[0].referrer_phone, "9000000001");
  assert.equal(db.leads[0].preferred_at, null);
});

test("a referral needs the referrer's details, and a different number", async () => {
  assert.equal((await refer({ ...ok, referrerName: "" })).status, 400);
  assert.equal((await refer({ ...ok, referrerPhone: "12345" })).status, 400);
  assert.equal((await refer({ ...ok, referrerPhone: ok.phone })).status, 400);
  assert.equal(db.leads.length, 0);
});

test("an unknown source is treated as a normal demo request", async () => {
  await refer({ ...ok, source: "hacker" });
  assert.equal(db.leads[0].source, "demo");
  assert.equal(db.leads[0].referrer_name, "");
});

const call = (method, body, token, query = "") => tm[method](new Request(`https://x.test/api/testimonials${query}`, {
  method, headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
  body: body ? JSON.stringify(body) : undefined,
}));

test("only the Paytoken admin can add, approve or delete testimonials", async () => {
  const t = { personName: "Ravi", shopName: "Ravi Tea", area: "Ameerpet", quote: "No more khata. Every cup is paid." };
  assert.equal((await call("POST", t)).status, 403);
  assert.equal((await call("POST", t, "shop-token")).status, 403);
  assert.equal((await call("GET", null, "shop-token")).status, 403);
  assert.equal((await call("POST", t, "admin-token")).status, 200);
  assert.equal(db.testimonials[0].approved, true, "new testimonials show on the website by default");
  await call("POST", { ...t, approved: false }, "admin-token");
  assert.equal(db.testimonials[1].approved, false, "unless the team unticks it");
  const id = db.testimonials[0].id;
  assert.equal((await call("PATCH", { id, approved: true }, "shop-token")).status, 403);
  assert.equal((await call("PATCH", { id, approved: false }, "admin-token")).status, 200);
  assert.equal(db.testimonials[0].approved, false);
  assert.equal((await call("DELETE", null, "shop-token", `?id=${id}`)).status, 403);
  assert.equal((await call("DELETE", null, "admin-token", `?id=${id}`)).status, 200);
  assert.equal(db.testimonials.length, 1);
});

test("testimonial text is cleaned (no HTML)", async () => {
  await call("POST", { personName: "Ravi", shopName: "Tea", quote: "<script>alert(1)</script> great shop" }, "admin-token");
  assert.ok(!db.testimonials[0].quote.includes("<"));
});

// ---------- Owner photos on testimonials ----------
const photo = await import("../../app/api/testimonials/photo/route.js");
const { fakeStorage } = await import("./fakeDb.mjs");
const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200, 1)]);
const upload = (id, body, token = "admin-token") => photo.POST(new Request(`https://x.test/api/testimonials/photo?id=${id}`, {
  method: "POST", headers: { "content-type": "image/jpeg", ...(token ? { authorization: `Bearer ${token}` } : {}) }, body,
}));

test("admin can add a star rating and an owner photo; it is stored and linked", async () => {
  const r = await call("POST", { personName: "Ravi", shopName: "Ravi Tea", quote: "No more khata at my stall!", rating: 4 }, "admin-token");
  const { id } = await r.json();
  assert.equal(db.testimonials[0].rating, 4);
  const up = await upload(id, jpeg);
  assert.equal(up.status, 200);
  assert.match(db.testimonials[0].photo_url, /^https:\/\/.+\/site-media\/testimonials\/.+\.jpg$/);
  assert.equal(Object.keys(fakeStorage).length, 1);
});

test("photo upload refuses non-images, other accounts and unknown testimonials", async () => {
  const r = await call("POST", { personName: "Ravi", shopName: "Ravi Tea", quote: "No more khata at my stall!" }, "admin-token");
  const { id } = await r.json();
  assert.equal(db.testimonials[0].rating, 5, "default 5 stars");
  assert.equal((await upload(id, jpeg, "shop-token")).status, 403);
  assert.equal((await upload(id, jpeg, null)).status, 403);
  assert.equal((await upload(id, Buffer.from("<script>alert(1)</script>"))).status, 400, "an HTML file pretending to be a photo");
  assert.equal((await upload("00000000-0000-0000-0000-000000000000", jpeg)).status, 404);
  assert.equal((await upload(id, Buffer.concat([jpeg, Buffer.alloc(2.1 * 1024 * 1024)]))).status, 413, "too big");
  assert.equal(db.testimonials[0].photo_url, undefined);
});
