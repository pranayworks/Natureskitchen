import { withSentryConfig } from "@sentry/nextjs/config";

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
};

// Sends errors to Sentry. Source maps upload only when SENTRY_AUTH_TOKEN is set in Vercel (optional).
export default withSentryConfig(nextConfig, {
  org: "pay-token",
  project: "paytoken-web",
  silent: true,
  tunnelRoute: "/monitoring", // errors go through our own site, so ad blockers don't drop them
  sourcemaps: { disable: !process.env.SENTRY_AUTH_TOKEN },
  telemetry: false,
});
