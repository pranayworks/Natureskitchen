import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";

// PhonePe Payment Gateway, Standard Checkout v2.
// Docs: https://developer.phonepe.com/payment-gateway/website-integration/standard-checkout/api-integration/api-integration-website

const HOSTS = {
  sandbox: {
    auth: "https://api-preprod.phonepe.com/apis/pg-sandbox/v1/oauth/token",
    pg: "https://api-preprod.phonepe.com/apis/pg-sandbox",
  },
  production: {
    auth: "https://api.phonepe.com/apis/identity-manager/v1/oauth/token",
    pg: "https://api.phonepe.com/apis/pg",
  },
};

const env = () => (process.env.PHONEPE_ENV === "production" ? HOSTS.production : HOSTS.sandbox);

export const phonepeConfigured = () =>
  !!(process.env.PHONEPE_CLIENT_ID && process.env.PHONEPE_CLIENT_SECRET && process.env.PHONEPE_CLIENT_VERSION);

// Reuse the token until shortly before it expires (PhonePe asks merchants not to fetch one per request).
let cached = { token: null, expiresAt: 0 };

async function getToken() {
  const now = Math.floor(Date.now() / 1000);
  if (cached.token && cached.expiresAt - 60 > now) return cached.token;
  const body = new URLSearchParams({
    client_id: process.env.PHONEPE_CLIENT_ID,
    client_version: process.env.PHONEPE_CLIENT_VERSION,
    client_secret: process.env.PHONEPE_CLIENT_SECRET,
    grant_type: "client_credentials",
  });
  const res = await fetch(env().auth, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`PhonePe auth failed (${res.status})`);
  const json = await res.json();
  cached = { token: json.access_token, expiresAt: Number(json.expires_at) || now + 600 };
  return cached.token;
}

// PhonePe order ids allow letters, digits, "_" and "-". Our order uuid without dashes fits.
export const toMerchantOrderId = (orderId) => "CT" + orderId.replace(/-/g, "");

// Starts a checkout. amountRupees is converted to paise. Returns the PhonePe page to send the customer to.
export async function createPayment({ orderId, amountRupees, redirectUrl }) {
  const token = await getToken();
  const res = await fetch(`${env().pg}/checkout/v2/pay`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `O-Bearer ${token}` },
    body: JSON.stringify({
      merchantOrderId: toMerchantOrderId(orderId),
      amount: Math.round(amountRupees * 100),
      expireAfter: 1200,
      metaInfo: { udf1: orderId },
      paymentFlow: { type: "PG_CHECKOUT", merchantUrls: { redirectUrl } },
    }),
    cache: "no-store",
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.redirectUrl) throw new Error(`PhonePe payment could not start (${res.status})`);
  return { redirectUrl: json.redirectUrl, phonepeOrderId: json.orderId };
}

// Asks PhonePe for the real status. Returns { state, amountPaise, transactionId }.
// state is COMPLETED, FAILED or PENDING.
export async function getPaymentStatus(orderId) {
  const token = await getToken();
  const res = await fetch(`${env().pg}/checkout/v2/order/${toMerchantOrderId(orderId)}/status?details=false`, {
    headers: { "Content-Type": "application/json", Authorization: `O-Bearer ${token}` },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`PhonePe status check failed (${res.status})`);
  const json = await res.json();
  const detail = Array.isArray(json.paymentDetails) ? json.paymentDetails[0] : null;
  return { state: json.state, amountPaise: Number(json.amount), transactionId: detail?.transactionId || json.orderId || "" };
}

// Webhook check: PhonePe sends Authorization = SHA256("username:password").
export function verifyWebhookAuth(header) {
  const user = process.env.PHONEPE_WEBHOOK_USERNAME;
  const pass = process.env.PHONEPE_WEBHOOK_PASSWORD;
  if (!user || !pass || !header) return false;
  const expected = createHash("sha256").update(`${user}:${pass}`).digest("hex");
  const got = header.replace(/^SHA256\s+/i, "").trim().toLowerCase();
  const a = Buffer.from(expected);
  const b = Buffer.from(got);
  return a.length === b.length && timingSafeEqual(a, b);
}
