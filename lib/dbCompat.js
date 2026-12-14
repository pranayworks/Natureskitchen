// Keeps the site working when the code is deployed before a database update has been run:
// if a query fails only because a newer column doesn't exist yet, it runs again without that column.
export const missingColumn = (e) =>
  !!e && (e.code === "42703" || e.code === "PGRST204" || /column .* does not exist|could not find the .* column/i.test(e.message || ""));

export const dropCols = (cols, names) => cols.split(",").map((s) => s.trim()).filter((c) => c && !names.includes(c)).join(", ");

// Which of the newer columns the error is about. Postgres says `column shops.features does not exist`,
// PostgREST says `Could not find the 'features' column of 'shops'`. Null when the error doesn't name one of them.
export function missingName(e, names) {
  const msg = String(e?.message || "") + " " + String(e?.details || "") + " " + String(e?.hint || "");
  const named = msg.match(/column\s+"?(?:[\w]+\.)?"?([\w]+)"?\s+does not exist/i) || msg.match(/could not find the\s+'?"?([\w]+)'?"?\s+column/i);
  if (named && names.includes(named[1])) return named[1];
  return names.find((n) => new RegExp(`\\b${n}\\b`).test(msg)) || null;
}

// run(cols) must return a Supabase query (a promise of { data, error }).
// Drops only the missing column(s), one at a time, so a column that does exist (say allow_cash)
// isn't thrown away just because another one (say features) hasn't been added yet.
export async function selectCompat(run, cols, newCols) {
  let res = await run(cols);
  let left = [...newCols];
  let current = cols;
  while (res.error && missingColumn(res.error) && left.length) {
    const gone = missingName(res.error, left);
    const drop = gone ? [gone] : left; // can't tell which one: drop them all, like before
    current = dropCols(current, drop);
    left = left.filter((c) => !drop.includes(c));
    res = await run(current);
  }
  return res;
}

// Same for writes: retries without the newer fields that are missing.
export async function writeCompat(run, row, newFields) {
  let res = await run(row);
  let left = newFields.filter((k) => k in row);
  const slim = { ...row };
  while (res.error && missingColumn(res.error) && left.length) {
    const gone = missingName(res.error, left);
    const drop = gone ? [gone] : left;
    for (const k of drop) delete slim[k];
    left = left.filter((k) => !drop.includes(k));
    res = await run(slim);
  }
  return res;
}
