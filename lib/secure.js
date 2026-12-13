import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";

// Constant-time string comparison for secret codes.
export function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

// A one-way hash of the caller's IP address for the day. Used only to stop one
// device from flooding the shop with unpaid orders; the IP itself is never stored.
export function clientHash(req) {
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("x-real-ip") || "unknown";
  const day = new Date().toISOString().slice(0, 10);
  const salt = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").slice(-16);
  return createHash("sha256").update(`${salt}|${day}|${ip}`).digest("hex").slice(0, 32);
}

// Strips control characters and trims free text typed by customers.
export const cleanText = (s, max) =>
  typeof s === "string" ? s.replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : "";
