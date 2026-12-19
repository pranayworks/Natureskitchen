// Sentry error reporting for Paytoken (project pay-token/paytoken-web).
// The DSN is a public key (it only allows sending errors in). NEXT_PUBLIC_SENTRY_DSN in Vercel overrides it;
// set NEXT_PUBLIC_SENTRY_DSN to "off" to turn reporting off.
const DSN_DEFAULT = "https://01b449a0abcf29cfa1b52b83e4b82e03@o4512628291600384.ingest.us.sentry.io/4512628301627392";
const env = process.env.NEXT_PUBLIC_SENTRY_DSN;
export const SENTRY_DSN = env === "off" ? "" : env || DSN_DEFAULT;

// Never send customer phone numbers, emails, UPI refs or tokens to Sentry.
const SECRET = /(phone|email|upi|vpa|token|password|secret|authorization|cookie|key)/i;
function scrub(obj, depth = 0) {
  if (!obj || typeof obj !== "object" || depth > 4) return obj;
  for (const k of Object.keys(obj)) {
    if (SECRET.test(k)) obj[k] = "[removed]";
    else if (typeof obj[k] === "string") obj[k] = obj[k].replace(/\b[6-9]\d{9}\b/g, "[phone]").replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[email]");
    else scrub(obj[k], depth + 1);
  }
  return obj;
}

export const sentryOptions = {
  dsn: SENTRY_DSN,
  enabled: !!SENTRY_DSN && process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_SENTRY_TEST !== "local",
  environment: process.env.VERCEL_ENV || process.env.NEXT_PUBLIC_VERCEL_ENV || "production",
  sendDefaultPii: false,
  tracesSampleRate: 0.1,
  beforeSend(event) {
    if (event.request) { delete event.request.cookies; delete event.request.data; if (event.request.headers) scrub(event.request.headers); }
    if (event.user) event.user = event.user.id ? { id: event.user.id } : undefined;
    scrub(event.extra); scrub(event.contexts);
    return event;
  },
  beforeBreadcrumb(b) { if (b.data) scrub(b.data); if (b.message) b.message = scrub({ m: b.message }).m; return b; },
  ignoreErrors: ["ResizeObserver loop", "Non-Error promise rejection captured", "Load failed", "Failed to fetch", "NetworkError when attempting to fetch resource", "AbortError"],
};
