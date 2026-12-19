"use client";
import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

// Last safety net: a crash anywhere shows this friendly page and is reported to Sentry.
export default function GlobalError({ error, reset }) {
  useEffect(() => { Sentry.captureException(error); }, [error]);
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", padding: 32, textAlign: "center" }}>
        <h1 style={{ fontSize: 22 }}>Something went wrong</h1>
        <p>Sorry about that. We have been told about it.</p>
        <button type="button" onClick={() => reset()} style={{ padding: "10px 18px", fontSize: 16, borderRadius: 10 }}>Try again</button>
        <p><a href="/">Go to home page</a></p>
      </body>
    </html>
  );
}
