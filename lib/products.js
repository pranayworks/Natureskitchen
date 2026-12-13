// The Paytoken product family. "live" = built and working today; the rest are on the roadmap.
export const PRODUCTS = [
  { key: "order", icon: "🎟️", name: "Paytoken Order", status: "live", line: "QR ordering, pay-first tokens and live KOT", href: "/features" },
  { key: "counter", icon: "🧾", name: "Paytoken Counter", status: "next", line: "Cash billing for walk-in customers, same tokens" },
  { key: "khata", icon: "📒", name: "Paytoken Khata", status: "next", line: "Safe credit for trusted regulars, with limits and UPI reminders" },
  { key: "stock", icon: "📦", name: "Paytoken Stock", status: "planned", line: "Milk, sugar and tea powder tracked as you sell, with low-stock alerts" },
  { key: "profit", icon: "💸", name: "Paytoken Profit", status: "planned", line: "Log daily expenses and see real profit, not just sales" },
  { key: "staff", icon: "👥", name: "Paytoken Staff", status: "planned", line: "QR attendance, daily wages and advances" },
  { key: "loyalty", icon: "⭐", name: "Paytoken Loyalty", status: "planned", line: "Digital stamp cards and offers for regulars" },
];
export const STATUS = { live: "Live", next: "Building next", planned: "Planned" };
