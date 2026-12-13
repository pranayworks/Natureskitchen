// The owner's end-of-day summary, as WhatsApp text and as template values.
const inr = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;
const clock = (h) => `${((h % 24) + 11) % 12 + 1} ${h % 24 < 12 ? "am" : "pm"}`;
export const hourName = (h) => (h == null ? "–" : `${clock(h)} – ${clock(h + 1)}`);
const dayName = (d) => new Date(`${d}T12:00:00+05:30`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });

export function vsYesterday(today, yesterday) {
  if (!yesterday) return today ? "First sales day to compare" : "No sales yesterday either";
  const pct = Math.round(((today - yesterday) / yesterday) * 100);
  return pct === 0 ? "Same as yesterday" : `${pct > 0 ? "▲ +" : "▼ "}${pct}% vs yesterday (${inr(yesterday)})`;
}

// s: { shopName, day, orders, revenue, cups, topItem, busyHour, yesterdayRevenue }
export function summaryParts(s) {
  return [
    s.shopName,
    dayName(s.day),
    Number(s.revenue || 0).toLocaleString("en-IN"),
    String(s.orders || 0),
    String(s.cups || 0),
    s.topItem || "–",
    hourName(s.busyHour),
    vsYesterday(Number(s.revenue || 0), Number(s.yesterdayRevenue || 0)),
  ];
}

export function summaryText(s) {
  const [shop, day, rev, orders, cups, top, busy, vs] = summaryParts(s);
  return [
    `🎟️ *${shop}* · ${day}`,
    ``,
    `💰 Sales: *₹${rev}* from ${orders} orders`,
    `🍵 Items sold: ${cups}`,
    `⭐ Top item: ${top}`,
    `⏰ Busiest hour: ${busy}`,
    `📈 ${vs}`,
    ``,
    `— Paytoken`,
  ].join("\n");
}
