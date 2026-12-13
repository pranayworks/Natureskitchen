// Tests for the nightly WhatsApp summary job and the wait time on the token page.
import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { db, resetDb, fakeRpc } from "./fakeDb.mjs";

process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-key-1234567890";
const cron = await import("../../app/api/cron/daily-summary/route.js");

const realFetch = globalThis.fetch;
let sent;
const row = (o) => ({ shop_id: "s1", shop_name: "Ravi Tea", phone: "9876543210", orders: 3, revenue: 95, cups: 7, top_item: "Tea", busy_hour: 17, yesterday_revenue: 60, ...o });

beforeEach(() => {
  resetDb();
  sent = [];
  process.env.CRON_SECRET = "cron-secret-123456";
  process.env.WHATSAPP_TOKEN = "wa-token";
  process.env.WHATSAPP_PHONE_NUMBER_ID = "123";
  db.shops.push({ id: "s1", name: "Ravi Tea" }, { id: "s2", name: "Quiet Shop" });
  fakeRpc.daily_summaries = () => ({ data: [row(), row({ shop_id: "s2", shop_name: "Quiet Shop", phone: "9000000002", orders: 0, revenue: 0 })], error: null });
  globalThis.fetch = async (url, init) => { sent.push({ url, body: JSON.parse(init.body) }); return new Response("{}", { status: 200 }); };
});
afterEach(() => { globalThis.fetch = realFetch; });

const run = (auth) => cron.GET(new Request("https://x.test/api/cron/daily-summary", { headers: auth ? { authorization: auth } : {} }));

test("only Vercel's scheduler (with the secret) can run the job", async () => {
  assert.equal((await run()).status, 401);
  assert.equal((await run("Bearer wrong")).status, 401);
  delete process.env.CRON_SECRET;
  assert.equal((await run("Bearer ")).status, 401, "no secret set: the job stays locked");
  assert.equal(sent.length, 0);
});

test("sends one WhatsApp per shop with sales; skips shops with no orders", async () => {
  const r = await (await run("Bearer cron-secret-123456")).json();
  assert.deepEqual({ sent: r.sent, skipped: r.skipped, failed: r.failed }, { sent: 1, skipped: 1, failed: 0 });
  assert.equal(sent.length, 1);
  assert.match(sent[0].url, /graph\.facebook\.com\/v\d+\.\d+\/123\/messages$/);
  assert.equal(sent[0].body.to, "919876543210");
  assert.equal(sent[0].body.template.name, "paytoken_daily_summary");
  const values = sent[0].body.template.components[0].parameters.map((p) => p.text);
  assert.equal(values.length, 8);
  assert.equal(values[0], "Ravi Tea");
  assert.equal(values[2], "95");
  assert.ok(db.shops.find((s) => s.id === "s1").summary_last_sent, "marked as sent so it never goes twice");
});

test("a failed WhatsApp send is reported and not marked as sent", async () => {
  globalThis.fetch = async () => new Response('{"error":{"message":"template not approved"}}', { status: 400 });
  const r = await (await run("Bearer cron-secret-123456")).json();
  assert.equal(r.failed, 1);
  assert.equal(db.shops.find((s) => s.id === "s1").summary_last_sent, undefined);
});
