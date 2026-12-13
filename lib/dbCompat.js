// Keeps the site working when the code is deployed before a database update has been run:
// if a query fails only because a newer column doesn't exist yet, it runs again without those columns.
export const missingColumn = (e) =>
  !!e && (e.code === "42703" || e.code === "PGRST204" || /column .* does not exist|could not find the .* column/i.test(e.message || ""));

export const dropCols = (cols, names) => cols.split(",").map((s) => s.trim()).filter((c) => c && !names.includes(c)).join(", ");

// run(cols) must return a Supabase query (a promise of { data, error }).
export async function selectCompat(run, cols, newCols) {
  const first = await run(cols);
  if (!first.error || !missingColumn(first.error)) return first;
  return run(dropCols(cols, newCols));
}

// Same for writes: retries without the newer fields.
export async function writeCompat(run, row, newFields) {
  const first = await run(row);
  if (!first.error || !missingColumn(first.error)) return first;
  const slim = { ...row };
  for (const k of newFields) delete slim[k];
  return run(slim);
}
