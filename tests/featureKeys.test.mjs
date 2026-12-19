import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { FEATURE_KEYS } from "../lib/features.js";

// The database must accept every feature the app offers, or ticking it in the console fails.
test("database feature lists match the app's features", () => {
  const dir = new URL("../supabase/migrations/", import.meta.url);
  const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
  for (const col of ["plans_unlocks_check", "shops_features_check"]) {
    let last = null;
    for (const f of files) {
      const sql = readFileSync(new URL(f, dir), "utf8");
      const m = [...sql.matchAll(new RegExp(`${col}\\s+check\\s*\\([a-z_]+\\s*<@\\s*array\\[([^\\]]+)\\]`, "gi"))].at(-1);
      if (m) last = m[1].match(/'([a-z_]+)'/g).map((s) => s.replace(/'/g, ""));
    }
    assert.ok(last, `no ${col} found`);
    assert.deepEqual([...last].sort(), [...FEATURE_KEYS].sort(), `${col} must list every feature`);
  }
});
