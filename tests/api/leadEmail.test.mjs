// Tests for the demo-request email, calendar link and calendar file.
// Run: node --import ./tests/api/register.mjs --test tests/api/leadEmail.test.mjs
import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { db, resetDb } from "./fakeDb.mjs";

process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-key-1234567890";
const mail = await import("../../lib/leadEmail.js");
const leads = await import("../../app/api/leads/route.js");

const lead = { id: "L1", name: "Ravi <b>", phone: "9876543210", shop_name: "Ravi & Sons Tea", shop_type: "Tea / coffee stall", area: "Ameerpet", message: "rush at 5" };
const realFetch = globalThis.fetch;
let sent;
let ip = 200;

beforeEach(() => {
  resetDb();
  ip += 1;
  sent = [];
  process.env.RESEND_API_KEY = "re_test";
  process.env.LEAD_NOTIFY_EMAIL = "owner@example.com";
  globalThis.fetch = async (url, init) => { sent.push({ url, body: JSON.parse(init.body), headers: init.headers }); return new Response('{"id":"x"}', { status: 200 }); };
});
afterEach(() => { globalThis.fetch = realFetch; });

test("no preferred time: reminder is the next 10:00 am India time", () => {
  const at9pm = new Date("2026-12-13T15:30:00Z"); // 9:00 pm IST
  assert.equal(mail.reminderTime(lead, at9pm).start.toISOString(), "2026-12-14T04:30:00.000Z"); // 10:00 am IST next day
  const at7am = new Date("2026-12-14T01:30:00Z"); // 7:00 am IST
  assert.equal(mail.reminderTime(lead, at7am).start.toISOString(), "2026-12-14T04:30:00.000Z"); // 10:00 am same day
});

test("preferred time is used for the calendar event", () => {
  const l = { ...lead, preferred_at: "2026-12-15T11:00:00.000Z" }; // 4:30 pm IST
  const link = mail.googleCalendarLink(l, new Date("2026-12-13T15:30:00Z"));
  const u = new URL(link);
  assert.equal(u.hostname, "calendar.google.com");
  assert.equal(u.searchParams.get("dates"), "20261215T110000Z/20261215T113000Z");
  assert.match(u.searchParams.get("text"), /Ravi & Sons Tea/);
  assert.match(u.searchParams.get("details"), /\+91 9876543210/);
});

test("calendar file is valid and has a 30-minute alarm", () => {
  const ics = mail.icsFile(lead, new Date("2026-12-13T15:30:00Z"));
  assert.match(ics, /^BEGIN:VCALENDAR\r\n/);
  assert.match(ics, /DTSTART:20261214T043000Z/);
  assert.match(ics, /TRIGGER:-PT30M/);
  assert.match(ics, /END:VCALENDAR\r\n$/);
});

test("email escapes customer text (no HTML injection)", () => {
  const html = mail.leadEmailHtml(lead);
  assert.ok(html.includes("Ravi &lt;b&gt;") && !html.includes("Ravi <b>"));
  assert.ok(html.includes("Add to Google Calendar"));
});

test("a demo request sends one email to the owner with the calendar file", async () => {
  const r = await leads.POST(new Request("https://example.test/api/leads", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": `10.2.0.${ip}` },
    body: JSON.stringify({ name: "Ravi", phone: "9876543210", shopName: "Ravi Tea", area: "Ameerpet", preferredAt: "2099-01-01T10:00" }),
  }));
  assert.equal(r.status, 200);
  assert.equal(db.leads[0].preferred_at, null, "a date too far ahead is dropped");
  assert.equal(sent.length, 1);
  assert.equal(sent[0].url, "https://api.resend.com/emails");
  assert.deepEqual(sent[0].body.to, ["owner@example.com"]);
  assert.equal(sent[0].body.attachments[0].filename, "paytoken-demo.ics");
});

test("a real near-future preferred time is saved as India time", async () => {
  const soon = new Date(Date.now() + 2 * 86400 * 1000 + 5.5 * 3600 * 1000).toISOString().slice(0, 16); // IST wall clock, 2 days ahead
  await leads.POST(new Request("https://example.test/api/leads", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": `10.2.1.${ip}` },
    body: JSON.stringify({ name: "Ravi", phone: "9876543210", shopName: "Ravi Tea", preferredAt: soon }),
  }));
  assert.equal(new Date(db.leads[0].preferred_at).toISOString(), new Date(`${soon}:00+05:30`).toISOString());
});

test("if email sending fails, the lead is still saved", async () => {
  globalThis.fetch = async () => { throw new Error("network down"); };
  const r = await leads.POST(new Request("https://example.test/api/leads", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": `10.2.2.${ip}` },
    body: JSON.stringify({ name: "Ravi", phone: "9876543210", shopName: "Ravi Tea" }),
  }));
  assert.equal(r.status, 200);
  assert.equal(db.leads.length, 1);
});

test("no email settings: nothing is sent, nothing breaks", async () => {
  delete process.env.RESEND_API_KEY;
  assert.deepEqual(await mail.sendLeadEmail(lead), { sent: false, reason: "not configured" });
  assert.equal(sent.length, 0);
});
