// Downloads rows as a CSV file that opens in Excel or Google Sheets.
export function downloadCsv(filename, columns, rows) {
  const esc = (v) => {
    const s = v == null ? "" : String(v);
    const safe = /^[=+\-@]/.test(s) ? `'${s}` : s; // stop spreadsheet formulas sneaking in
    return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  const text = [columns.map(([, label]) => esc(label)).join(","), ...rows.map((r) => columns.map(([key]) => esc(typeof key === "function" ? key(r) : r[key])).join(","))].join("\n");
  const url = URL.createObjectURL(new Blob(["﻿" + text], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: filename });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
