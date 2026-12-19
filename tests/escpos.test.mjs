import { test } from "node:test";
import assert from "node:assert/strict";
import { kotLines, billLines, testLines } from "../lib/receipt.js";
import { textBytes, rasterBytes, needsPicture, pair, COLS } from "../lib/escpos.js";

// Reads back the printed rows (and whether each is double size) from ESC/POS bytes.
function printedRows(b) {
  const rows = []; let cur = "", big = false;
  for (let i = 0; i < b.length; i++) {
    const c = b[i];
    if (c === 0x1b) { i += b[i + 1] === 0x40 ? 1 : 2; continue; }
    if (c === 0x1d) { if (b[i + 1] === 0x21) big = b[i + 2] !== 0; i += b[i + 1] === 0x56 ? 3 : 2; continue; }
    if (c === 0x0a) { rows.push([cur, big]); cur = ""; continue; }
    cur += String.fromCharCode(c);
  }
  return rows;
}
const ascii = (bytes) => Buffer.from(bytes).toString("latin1");
const order = { token: 42, paid_at: "2026-12-19T07:30:00Z", table_no: 4, items: [{ qty: 2, name: "Chicken biryani", price: 220, notes: ["Extra spicy"] }], amount: 440, payment_mode: "table" };
const bill = { shop: { name: "Ravi Hotel", address: "Ameerpet, Hyderabad", phone: "9000000000", gstin: "36ABCDE1234F1Z5" }, bill_no: 7, table: 4, billed_at: "2026-12-19T08:00:00Z",
  gst_percent: 5, prices_include_gst: true, items: [{ name: "Chicken biryani", qty: 2, price: 220, amount: 440 }, { name: "Coke", qty: 1, price: 40, amount: 40 }],
  item_total: 480, taxable: 457.14, cgst: 11.43, sgst: 11.43, round_off: 0, total: 480, pay_method: "upi" };

test("KOT slip has token, table, items, notes and stays on the table bill", () => {
  const t = ascii(textBytes(kotLines(order, "Ravi Hotel"), 58));
  for (const s of ["TOKEN 42", "TABLE 4", "2 x Chicken biryani", "Rs.440", "* Extra spicy", "ON TABLE BILL"]) assert.ok(t.includes(s), s);
  assert.ok(t.startsWith("\x1b@"), "printer reset first");
  assert.ok(t.includes("\x1dVB\x00"), "cuts at the end");
});

test("cash KOT says collect cash; every line fits the paper", () => {
  const lines = kotLines({ ...order, table_no: null, payment_mode: "cash", cash_received_at: null }, "Ravi Tea Point");
  const t = ascii(textBytes(lines, 58));
  assert.ok(t.includes("CASH - COLLECT") && t.includes("COLLECT CASH FIRST"));
  for (const paper of [58, 80]) {
    for (const [r, big] of printedRows(textBytes(lines, paper))) assert.ok(r.length <= (big ? COLS[paper] / 2 : COLS[paper]), `fits ${paper}mm: "${r}"`);
  }
});

test("GST bill shows GSTIN, CGST, SGST and total", () => {
  const t = ascii(textBytes(billLines(bill), 80));
  for (const s of ["TAX INVOICE", "GSTIN: 36ABCDE1234F1Z5", "CGST @ 2.5%", "11.43", "SGST @ 2.5%", "457.14", "Rs.480.00", "Bill No: 7", "Table: 4", "UPI", "Billing by Paytoken"]) assert.ok(t.includes(s), s);
});

test("Telugu names switch to picture printing; English stays text", () => {
  assert.equal(needsPicture(kotLines(order, "Ravi Hotel")), false);
  assert.equal(needsPicture(kotLines({ ...order, items: [{ qty: 1, name: "బిర్యానీ", price: 200 }] }, "Ravi Hotel")), true);
  assert.equal(needsPicture(testLines(58)), false);
});

test("long item names wrap and prices stay right-aligned", () => {
  const rows = pair("1 x Special Hyderabadi chicken dum biryani family pack", "Rs.1,200", 32);
  assert.ok(rows.length > 1);
  assert.ok(rows.every((r) => r.length <= 32));
  assert.ok(rows.at(-1).endsWith("Rs.1,200") && rows.at(-1).length === 32);
});

test("raster command has the right size header and bits", () => {
  const w = 16, h = 2, bits = new Uint8Array(w * h); bits[0] = 1; bits[w + 15] = 1;
  const b = rasterBytes(bits, w, h);
  const i = Buffer.from(b).indexOf(Buffer.from([0x1d, 0x76, 0x30, 0]));
  assert.deepEqual([...b.slice(i + 4, i + 8)], [2, 0, 2, 0]);
  assert.deepEqual([...b.slice(i + 8, i + 12)], [0x80, 0, 0, 0x01]);
});

import { thumbOf } from "../lib/photoUrl.js";
test("menu list uses the small copy of our photos only", () => {
  assert.equal(thumbOf("https://x.supabase.co/storage/v1/object/public/menu-photos/s/i-ab12.jpg"), "https://x.supabase.co/storage/v1/object/public/menu-photos/s/i-ab12-t.jpg");
  assert.equal(thumbOf("https://x.supabase.co/storage/v1/object/public/menu-photos/s/i-ab12.webp"), "https://x.supabase.co/storage/v1/object/public/menu-photos/s/i-ab12-t.jpg");
  assert.equal(thumbOf("https://example.com/a.jpg"), "https://example.com/a.jpg");
  assert.equal(thumbOf(null), null);
});
