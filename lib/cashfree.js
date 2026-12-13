import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

// Cashfree Payment Gateway (PG API).
// Docs: https://www.cashfree.com/docs/api-reference/payments/latest/orders/create

const API_VERSION = "2026-01-01";
const base = () => (process.env.CASHFREE_ENV === "production" ? "https://api.cashfree.com/pg" : "https://sandbox.cashfree.com/pg");

export const cashfreeConfigured = () => !!(process.env.CASHFREE_CLIENT_ID && process.env.CASHFREE_CLIENT_SECRET);

const headers = () => ({
  "Content-Type": "application/json",
  "x-api-version": API_VERSION,
  "x-client-id": process.env.CASHFREE_CLIENT_ID,
  "x-client-secret": process.env.CASHFREE_CLIENT_SECRET,
});

// Cashfree order ids allow letters, digits, "-" and "_". "NK" + our uuid without dashes.
export const toCashfreeOrderId = (orderId) => "NK" + orderId.replace(/-/g, "");
export const fromCashfreeOrderId = (id) => {
  const hex = typeof id === "string" && /^NK[0-9a-f]{32}$/i.test(id) ? id.slice(2) : null;
  return hex && `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
};

// Creates a Cashfree order and returns the session id the browser checkout needs.
export async function createCashfreeOrder({ orderId, amountRupees, phone, returnUrl, notifyUrl }) {
  const res = await fetch(`${base()}/orders`, {
    method: "POST",
    headers: { ...headers(), "x-idempotency-key": orderId },
    body: JSON.stringify({
      order_id: toCashfreeOrderId(orderId),
      order_amount: amountRupees,
      order_currency: "INR",
      customer_details: { customer_id: `c${phone}`, customer_phone: phone },
      order_meta: { return_url: returnUrl, ...(notifyUrl?.startsWith("https://") ? { notify_url: notifyUrl } : {}) },
      order_note: "Natures Kitchen Tea Stall order",
    }),
    cache: "no-store",
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.payment_session_id) throw new Error(`Cashfree order could not be created (${res.status})`);
  return { paymentSessionId: json.payment_session_id };
}

// Asks Cashfree for the real status. order_status is PAID when the money has arrived.
export async function getCashfreeOrder(orderId) {
  const res = await fetch(`${base()}/orders/${toCashfreeOrderId(orderId)}`, { headers: headers(), cache: "no-store" });
  if (!res.ok) throw new Error(`Cashfree status check failed (${res.status})`);
  const json = await res.json();
  return { status: json.order_status, amount: Number(json.order_amount), ref: json.cf_order_id ? String(json.cf_order_id) : "" };
}

// Webhook check: base64(HMAC-SHA256(timestamp + rawBody, client secret)) must equal x-webhook-signature.
export function verifyCashfreeSignature(rawBody, timestamp, signature) {
  const secret = process.env.CASHFREE_CLIENT_SECRET;
  if (!secret || !timestamp || !signature) return false;
  const expected = createHmac("sha256", secret).update(timestamp + rawBody).digest("base64");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}
