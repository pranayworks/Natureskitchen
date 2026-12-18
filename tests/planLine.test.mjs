import { test } from "node:test";
import assert from "node:assert/strict";
import { autopayLine } from "../lib/planLine.js";

test("owner's plan card: AutoPay on shows the next charge; otherwise the renewal date", () => {
  const on = autopayLine({ autopay_status: "ACTIVE", autopay_amount: 999, autopay_next_date: "2027-01-15" });
  assert.equal(on.tone, "ok");
  assert.match(on.text, /AutoPay on · next charge ₹999 on 15 Jan 2027/);
  assert.equal(autopayLine({ autopay_status: "LINK_SENT" }).tone, "wait");
  assert.equal(autopayLine({ autopay_status: "ON_HOLD" }).tone, "bad");
  assert.match(autopayLine({ autopay_status: "NONE", paid_until: "2027-02-01" }).text, /Renews on 1 Feb 2027/);
  assert.equal(autopayLine({}), null);
});
