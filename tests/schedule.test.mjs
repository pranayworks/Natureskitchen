import { test } from "node:test";
import assert from "node:assert/strict";
import { pickupSlots, checkPickup, slotLabel, isUpcoming, checkArrive, isOnTheWay } from "../lib/schedule.js";

// 10:07 am India time = 04:37 UTC
const now = new Date("2026-12-20T04:37:00Z");

test("order for later: choices start ~20 min ahead on 15-minute steps, today only, within hours", () => {
  const slots = pickupSlots({}, now);
  assert.equal(slotLabel(slots[0]), "10:30 am");
  assert.equal(slotLabel(slots[1]), "10:45 am");
  assert.equal(slotLabel(slots.at(-1)), "6:00 pm"); // 8 hours ahead
  const shut = pickupSlots({ opens_at: "06:00:00", closes_at: "12:00:00", closed_days: [] }, now);
  assert.equal(slotLabel(shut.at(-1)), "11:45 am");
  const late = pickupSlots({}, new Date("2026-12-20T18:00:00Z")); // 11:30 pm: nothing left today
  assert.equal(late.length, 0);
});

test("order for later: the server only accepts a real choice", () => {
  const ok = pickupSlots({}, now)[2].toISOString();
  assert.ok(checkPickup({}, ok, now));
  assert.equal(checkPickup({}, new Date(now.getTime() + 5 * 60000).toISOString(), now), null); // too soon
  assert.equal(checkPickup({}, "2026-12-21T05:00:00Z", now), null); // tomorrow
  assert.equal(checkPickup({}, "2026-12-20T05:07:00Z", now), null); // not on a 15-minute step
  assert.equal(checkPickup({}, "nonsense", now), null);
  assert.equal(checkPickup({ opens_at: "06:00:00", closes_at: "11:00:00", closed_days: [] }, "2026-12-20T06:00:00Z", now), null); // 11:30 am, shop closed
});

test("KOT: a later order waits until 20 minutes before its time", () => {
  assert.equal(isUpcoming({ pickup_at: "2026-12-20T05:30:00Z" }, now), true);
  assert.equal(isUpcoming({ pickup_at: "2026-12-20T04:50:00Z" }, now), false);
  assert.equal(isUpcoming({ pickup_at: null }, now), false);
});

test("on my way: ready in 5–30 min while the shop is open; other values refused", () => {
  assert.equal(slotLabel(checkArrive({}, 10, now)), "10:17 am");
  assert.equal(checkArrive({}, 7, now), null);
  assert.equal(checkArrive({}, "abc", now), null);
  assert.equal(checkArrive({ opens_at: "06:00", closes_at: "10:15" }, 15, now), null, "shop closes before they arrive");
  const o = { paid_at: now.toISOString(), pickup_at: checkArrive({}, 15, now).toISOString() };
  assert.equal(isOnTheWay(o), true);
  assert.equal(isOnTheWay({ paid_at: now.toISOString(), pickup_at: new Date(now.getTime() + 3 * 3600000).toISOString() }), false);
  assert.equal(isUpcoming(o, now), false, "made straight away, not parked in 'For later'");
});
