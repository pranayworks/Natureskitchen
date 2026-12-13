// Unit tests: wait-time estimate and the daily summary text.
import { test } from "node:test";
import assert from "node:assert/strict";
import { minutesPerOrder, estimateMinutes } from "../lib/waitTime.js";
import { summaryText, summaryParts, hourName, vsYesterday } from "../lib/summary.js";

const at = (min) => new Date(Date.UTC(2026, 11, 13, 11, 0) + min * 60000).toISOString();

test("not enough data: uses 1.5 minutes per order", () => {
  assert.equal(minutesPerOrder([]), 1.5);
  assert.equal(minutesPerOrder([at(0), at(2)]), 1.5);
});

test("learns the shop's real speed from recent orders", () => {
  assert.equal(minutesPerOrder([at(0), at(2), at(4), at(6), at(8), at(10)]), 2);
  // a 40-minute quiet spell is ignored, not counted as cooking time
  assert.equal(minutesPerOrder([at(0), at(1), at(2), at(3), at(4), at(44), at(45)]), 1);
  // order of the times doesn't matter
  assert.equal(minutesPerOrder([at(6), at(0), at(4), at(2), at(8)]), 2);
});

test("speed is kept within sensible limits", () => {
  assert.equal(minutesPerOrder([at(0), at(0.1), at(0.2), at(0.3), at(0.4)]), 0.5);
  assert.equal(minutesPerOrder([at(0), at(10), at(20), at(30), at(40)]), 6);
});

test("estimate grows with the queue and never shows 0 or silly numbers", () => {
  assert.equal(estimateMinutes({ ahead: 0, perOrder: 2 }), 2);
  assert.equal(estimateMinutes({ ahead: 3, perOrder: 2 }), 8);
  assert.equal(estimateMinutes({ ahead: 0, perOrder: 2, waitedMin: 1.2 }), 1, "first in line: time already waited is taken off");
  assert.equal(estimateMinutes({ ahead: 0, perOrder: 2, waitedMin: 9 }), 1, "never below 1 minute");
  assert.equal(estimateMinutes({ ahead: 100, perOrder: 6 }), 45, "capped at 45 minutes");
});

test("busiest hour and comparison read naturally", () => {
  assert.equal(hourName(17), "5 pm – 6 pm");
  assert.equal(hourName(11), "11 am – 12 pm");
  assert.equal(hourName(23), "11 pm – 12 am");
  assert.equal(hourName(0), "12 am – 1 am");
  assert.equal(hourName(null), "–");
  assert.equal(vsYesterday(4820, 4300), "▲ +12% vs yesterday (₹4,300)");
  assert.equal(vsYesterday(90, 100), "▼ -10% vs yesterday (₹100)");
  assert.equal(vsYesterday(100, 0), "First sales day to compare");
});

test("summary message has every number the owner needs", () => {
  const s = { shopName: "Ravi Tea", day: "2026-12-13", orders: 312, revenue: 4820, cups: 340, topItem: "Ginger tea", busyHour: 17, yesterdayRevenue: 4300 };
  const text = summaryText(s);
  for (const part of ["Ravi Tea", "Sun, 13 Dec", "₹4,820", "312 orders", "340", "Ginger tea", "5 pm – 6 pm", "+12%"]) assert.ok(text.includes(part), part);
  assert.equal(summaryParts(s).length, 8, "matches the 8 slots in the WhatsApp template");
});
