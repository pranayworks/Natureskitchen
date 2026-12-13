"use client";
import { useState } from "react";

// "What do you sell?" Tap your kind of shop to see what changes for you.
const TYPES = [
  { k: "tea", icon: "🍵", label: "Tea & coffee", pain: "100s of small ₹10–₹20 orders, regulars on khata, and a crowd at 5 pm.",
    gets: ["Every cup paid before it's made", "\"Less sugar\", \"strong\" printed on the slip", "Regulars reorder their usual in one tap", "\"Add a biscuit for ₹10?\" in every cart"] },
  { k: "tiffin", icon: "🥘", label: "Tiffin centre", pain: "Morning rush, mixed-up plates, and customers who \"will pay tomorrow\".",
    gets: ["Token on every plate, no shouting", "Their phone buzzes when food is ready", "Busiest-hour report to plan staff", "Telugu menu for every customer"] },
  { k: "juice", icon: "🥤", label: "Juice & beverages", pain: "Long waits while juice is made, and people leave the line.",
    gets: ["Order and pay while standing in line", "\"2 orders ahead of you\" on their phone", "Mark items out of stock in one tap", "Popular-today badges sell your best items"] },
  { k: "fastfood", icon: "🍔", label: "Fast food & chaat", pain: "Evening crowd, wrong orders, cash and change mistakes.",
    gets: ["Paid orders appear live on the KOT screen", "58mm slips for the kitchen", "UPI payments, less cash to count", "Daily money report, no surprises"] },
  { k: "bakery", icon: "🧁", label: "Bakery & sweets", pain: "Many items, many prices, and busy festival days.",
    gets: ["Your full menu with categories", "Change prices yourself anytime", "Share your menu link on WhatsApp groups", "Google review requests from happy customers"] },
  { k: "canteen", icon: "🏫", label: "College & office canteen", pain: "Lunch-hour queue, and everyone wants to pay at once.",
    gets: ["Students order from their seat", "Token + live queue position", "Built and tested for crowds", "Daily report for the owner"] },
];

export default function ShopTypePicker() {
  const [sel, setSel] = useState(TYPES[0].k);
  const t = TYPES.find((x) => x.k === sel);
  return (
    <section className="mk-sec" id="for-you">
      <div className="wrap">
        <h2>What do you sell?</h2>
        <p className="sub">Tap your shop to see what Paytoken changes for you.</p>
        <div className="tabs" role="group" aria-label="Type of shop">
          {TYPES.map((x) => (
            <button key={x.k} type="button" className="chip" aria-pressed={x.k === sel} onClick={() => setSel(x.k)}>
              <span aria-hidden="true">{x.icon}</span> {x.label}
            </button>
          ))}
        </div>
        <div className="card mk-pick" aria-live="polite" key={t.k}>
          <div>
            <div className="muted" style={{ fontWeight: 700, fontSize: 13, textTransform: "uppercase", letterSpacing: 1 }}>Today</div>
            <p style={{ fontSize: 19, margin: "6px 0 0" }}>{t.pain}</p>
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 13, textTransform: "uppercase", letterSpacing: 1, color: "var(--ok)" }}>With Paytoken</div>
            <ul>{t.gets.map((g) => <li key={g}>✅ {g}</li>)}</ul>
          </div>
          <a href="/#demo" className="btn btn-red" style={{ justifySelf: "start" }}>Book a demo for my {t.label.toLowerCase()} shop</a>
        </div>
      </div>
    </section>
  );
}
