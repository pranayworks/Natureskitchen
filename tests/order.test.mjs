import { test } from "node:test";
import assert from "node:assert/strict";
import { validateLines, priceOrder, popularItemIds } from "../lib/order.js";
import { cleanNotes, hasOptions } from "../lib/options.js";

const menu = [
  { id: "tea", name: "Tea", price: 12, available: true, counter_only: false },
  { id: "coffee", name: "Coffee", price: 20, available: true, counter_only: false },
  { id: "cig", name: "Cigarettes", price: 0, available: true, counter_only: true },
  { id: "gone", name: "Samosa", price: 15, available: false, counter_only: false },
];

test("prices come from the menu, not the customer", () => {
  const { items, amount } = priceOrder([{ itemId: "tea", qty: 2 }, { itemId: "coffee", qty: 1 }], menu);
  assert.equal(amount, 44);
  assert.deepEqual(items.map((i) => [i.name, i.qty, i.price]), [["Tea", 2, 12], ["Coffee", 1, 20]]);
});

test("counter-only, unavailable and unknown items are dropped", () => {
  const { items, amount } = priceOrder([{ itemId: "cig", qty: 1 }, { itemId: "gone", qty: 1 }, { itemId: "x", qty: 1 }], menu);
  assert.equal(items.length, 0);
  assert.equal(amount, 0);
});

test("duplicate lines merge and quantity is capped", () => {
  const { items } = priceOrder([{ itemId: "tea", qty: 15 }, { itemId: "tea", qty: 15 }], menu);
  assert.equal(items[0].qty, 20);
});

test("same tea with different notes stays as separate lines", () => {
  const { items, amount } = priceOrder(
    [{ itemId: "tea", qty: 1, notes: ["Less sugar"] }, { itemId: "tea", qty: 2, notes: [] }, { itemId: "tea", qty: 1, notes: ["Less sugar"] }],
    menu,
  );
  assert.equal(items.length, 2);
  assert.deepEqual(items.map((i) => [i.qty, i.notes]), [[2, ["Less sugar"]], [2, []]]);
  assert.equal(amount, 48);
});

test("unknown and contradictory notes are cleaned", () => {
  assert.deepEqual(cleanNotes(["Less sugar", "No sugar", "<script>", "Strong", "Light"]), ["No sugar", "Strong"]);
  assert.deepEqual(cleanNotes("x"), []);
});

test("drinks get customisation, snacks do not", () => {
  assert.equal(hasOptions("Tea", "Ginger tea"), true);
  assert.equal(hasOptions("Beverages", "Badam milk"), true);
  assert.equal(hasOptions("Snacks", "Samosa"), false);
});

test("bad input is rejected", () => {
  assert.equal(validateLines([]), null);
  assert.equal(validateLines([{ itemId: "tea", qty: 0 }]), null);
  assert.equal(validateLines([{ itemId: "tea", qty: 1.5 }]), null);
  assert.equal(validateLines([{ itemId: 5, qty: 1 }]), null);
  assert.equal(validateLines([{ itemId: "tea", qty: 1, notes: "x" }]), null);
  assert.deepEqual(validateLines([{ itemId: "tea", qty: "2" }]), [{ itemId: "tea", qty: 2, notes: [] }]);
});

test("popular items need at least 2 cups", () => {
  const orders = [{ items: [{ item_id: "tea", qty: 3 }, { item_id: "coffee", qty: 1 }] }, { items: [{ item_id: "coffee", qty: 1 }] }];
  assert.deepEqual(popularItemIds(orders), ["tea", "coffee"]);
});
