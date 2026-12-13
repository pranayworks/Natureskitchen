import { rupees } from "@/lib/format";

// WhatsApp link with the shop's menu and ordering link, ready to send to a group.
export function whatsappMenuLink(shop, items, line = "Order & pay on your phone, collect with a token:", url = "") {
  const lines = items
    .filter((i) => !i.counter_only && i.price > 0)
    .slice(0, 15)
    .map((i) => `• ${i.name} – ${rupees(i.price)}`);
  const text = [`☕ *${shop.name}*${shop.area ? ` (${shop.area})` : ""}`, "", ...lines, "", line, url].join("\n");
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
