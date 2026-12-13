// Pure helpers for building an order from a cart. The server always uses the
// prices stored in the database, never prices sent by the customer's phone.

export const MAX_LINES = 30;
export const MAX_QTY = 20;

export function validateLines(lines) {
  if (!Array.isArray(lines) || lines.length === 0 || lines.length > MAX_LINES) return null;
  const clean = [];
  for (const l of lines) {
    const qty = Number(l?.qty);
    if (typeof l?.itemId !== "string" || l.itemId.length > 64) return null;
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) return null;
    clean.push({ itemId: l.itemId, qty });
  }
  return clean;
}

// menu: rows from menu_items for this shop. Returns { items, amount }.
export function priceOrder(lines, menu) {
  const byId = new Map(menu.map((m) => [m.id, m]));
  const merged = new Map();
  for (const l of lines) {
    const m = byId.get(l.itemId);
    if (!m || !m.available || m.counter_only || m.price <= 0) continue;
    merged.set(m.id, Math.min(MAX_QTY, (merged.get(m.id) || 0) + l.qty));
  }
  const items = [...merged].map(([id, qty]) => {
    const m = byId.get(id);
    return { item_id: id, name: m.name, qty, price: m.price };
  });
  const amount = items.reduce((s, i) => s + i.qty * i.price, 0);
  return { items, amount };
}
