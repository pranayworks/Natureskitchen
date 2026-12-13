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
  assert.equal(db.testimonials[0].approved, false, "new testimonials start hidden");
  const id = db.testimonials[0].id;
  assert.equal((await call("PATCH", { id, approved: true }, "shop-token")).status, 403);
  assert.equal((await call("PATCH", { id, approved: true }, "admin-token")).status, 200);
  assert.equal(db.testimonials[0].approved, true);
  assert.equal((await call("DELETE", null, "shop-token", `?id=${id}`)).status, 403);
  assert.equal((await call("DELETE", null, "admin-token", `?id=${id}`)).status, 200);
  assert.equal(db.testimonials.length, 0);
});

test("testimonial text is cleaned (no HTML)", async () => {
  await call("POST", { personName: "Ravi", shopName: "Tea", quote: "<script>alert(1)</script> great shop" }, "admin-token");
  assert.ok(!db.testimonials[0].quote.includes("<"));
});
