import { test } from "node:test";
import assert from "node:assert/strict";
import { usageReport } from "../lib/usage.js";
const MB = 1024 ** 2;
test("storage meter warns at 70% and 90% of the plan", () => {
  const base = { files_bytes: 10 * MB, photos: 40, orders: 1000, orders_30d: 30000, shops: 5 };
  assert.equal(usageReport({ ...base, db_bytes: 100 * MB }, "free").worst, "ok");
  assert.equal(usageReport({ ...base, db_bytes: 360 * MB }, "free").db.level, "warn");
  assert.equal(usageReport({ ...base, db_bytes: 460 * MB }, "free").worst, "critical");
  const pro = usageReport({ ...base, db_bytes: 460 * MB }, "pro");
  assert.equal(pro.worst, "ok");
  assert.equal(pro.plan, "Supabase Pro");
  assert.ok(pro.monthsLeft > 200 && pro.monthsLeft < 300, String(pro.monthsLeft)); // ~7.5 GB left / ~29 MB a month
});
