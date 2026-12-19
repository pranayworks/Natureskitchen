import * as Sentry from "@sentry/nextjs";

// Sends one test error to Sentry, to check reporting works after a deploy.
// Needs ?code= the first 8 letters of the deployed commit, so strangers can't fill Sentry with junk.
export async function GET(req) {
  const code = new URL(req.url).searchParams.get("code") || "";
  const sha = (process.env.VERCEL_GIT_COMMIT_SHA || "").slice(0, 8);
  if (!sha || code !== sha) return Response.json({ ok: false }, { status: 404 });
  const id = Sentry.captureException(new Error(`Sentry check from Paytoken (${sha})`));
  await Sentry.flush(3000);
  return Response.json({ ok: true, sent: !!id });
}
