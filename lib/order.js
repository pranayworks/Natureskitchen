// Pure helpers for building an order from a cart. The server always uses the
// prices stored in the database, never prices sent by the customer's phone.
import { cleanNotes, lineKey, optionsFor } from "./options.js";

export const MAX_LINES = 30;
export const MAX_QTY = 20;

export function validateLines(lines) {
  if (!Array.isArray(lines) || lines.length === 0 || lines.length > MAX_LINES) return null;
  const clean = [];
  for (const l of lines) {
    const qty = Number(l?.qty);
    if (typeof l?.itemId !== "string" || l.itemId.length > 64) return null;
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) return null;
    if (l.notes !== undefined && (!Array.isArray(l.notes) || l.notes.length > 5)) return null;
    clean.push({ itemId: l.itemId, qty, notes: cleanNotes(l.notes) });
  }
  return clean;
}

// menu: rows from menu_items for this shop. Returns { items, amount }.
// options: false for shops whose plan has no item options (less sugar, no onion…): choices are dropped.
export function priceOrder(lines, menu, { options = true } = {}) {
  const byId = new Map(menu.map((m) => [m.id, m]));
  const merged = new Map();
  for (const l of lines) {
    const m = byId.get(l.itemId);
    if (!m || !m.available || m.counter_only || m.price <= 0) continue;
    const notes = options ? cleanNotes(l.notes, optionsFor(m.category, m.name, !!m.spice)) : []; // only this item's own choices
    const key = lineKey(m.id, notes);
    const prev = merged.get(key);
    merged.set(key, { id: m.id, notes, qty: Math.min(MAX_QTY, (prev?.qty || 0) + l.qty) });
  }
  const items = [...merged.values()].map(({ id, notes, qty }) => {
    const m = byId.get(id);
    return { item_id: id, name: m.name, qty, price: m.price, notes };
  });
  const amount = items.reduce((s, i) => s + i.qty * i.price, 0);
  return { items, amount };
}

// Top item ids from today's orders, most ordered first.
export function popularItemIds(orders, limit = 3) {
  const count = new Map();
  for (const o of orders) for (const i of o.items || []) count.set(i.item_id, (count.get(i.item_id) || 0) + (i.qty || 0));
  return [...count].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, limit).map(([id]) => id);
}
