// "Order for later": the customer picks a time later today when their order should be ready.
// Works on the phone (to show the choices) and on the server (to check the choice).
import { isOpenAt, indiaClock } from "./hours.js";

export const STEP_MIN = 15; // choices every 15 minutes
export const LEAD_MIN = 20; // earliest choice: about 20 minutes from now
export const AHEAD_MIN = 8 * 60; // latest choice: 8 hours from now, and always today

const dayOf = (d) => new Date(d.getTime() + 5.5 * 3600000).toISOString().slice(0, 10);

// The times a customer can pick right now (Date objects), within the shop's open hours.
export function pickupSlots(shop, now = new Date()) {
  const { min } = indiaClock(now);
  const first = Math.ceil((min + LEAD_MIN) / STEP_MIN) * STEP_MIN; // India minute of the first choice
  const today = dayOf(now);
  const out = [];
  for (let m = first; m <= min + AHEAD_MIN && m < 24 * 60; m += STEP_MIN) {
    const d = new Date(now.getTime() + (m - min) * 60000);
    d.setUTCSeconds(0, 0);
    if (dayOf(d) !== today) break;
    if (isOpenAt(shop, d)) out.push(d);
  }
  return out;
}

// "5:30 pm" in India time.
export function slotLabel(d) {
  const { min } = indiaClock(new Date(d));
  const h = Math.floor(min / 60), mm = min % 60;
  return `${((h + 11) % 12) + 1}:${String(mm).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

// Server check of the customer's choice. Returns a Date, or null if it isn't allowed.
// A little slack: the customer may have picked a minute or two before paying.
export function checkPickup(shop, value, now = new Date()) {
  if (typeof value !== "string" || value.length > 40) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  const ahead = (d.getTime() - now.getTime()) / 60000;
  if (ahead < LEAD_MIN - 10 || ahead > AHEAD_MIN + STEP_MIN) return null;
  if (dayOf(d) !== dayOf(now)) return null;
  if (indiaClock(d).min % STEP_MIN !== 0) return null;
  if (!isOpenAt(shop, d)) return null;
  return d;
}

// KOT: a scheduled order moves to "Make now" this many minutes before its time.
export const PREP_MIN = 20;
export const isUpcoming = (order, now = new Date()) =>
  !!order.pickup_at && new Date(order.pickup_at).getTime() - now.getTime() > PREP_MIN * 60000;

// "I'm on my way": ready when the customer arrives in a few minutes. pickup_at = now + their choice.
export const ARRIVE_CHOICES = [5, 10, 15, 20, 30];
export function checkArrive(shop, minutes, now = new Date()) {
  const n = Number(minutes);
  if (!ARRIVE_CHOICES.includes(n)) return null;
  const d = new Date(Math.ceil((now.getTime() + n * 60000) / 60000) * 60000);
  if (!isOpenAt(shop, d)) return null;
  return d;
}
// An order placed "on the way" (arrival within about half an hour of paying), for the KOT label.
export const isOnTheWay = (order) => !!order.pickup_at && !!order.paid_at
  && new Date(order.pickup_at).getTime() - new Date(order.paid_at).getTime() <= 31 * 60000;
