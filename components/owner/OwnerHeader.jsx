"use client";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabaseBrowser";

export default function OwnerHeader({ email }) {
  return (
    <header className="band no-print">
      <div className="wrap row" style={{ justifyContent: "space-between", padding: "12px 16px" }}>
        <Link href="/dashboard" style={{ textDecoration: "none", fontWeight: 800, fontSize: 20 }}>☕ Natures Kitchen Tea Stall</Link>
        <div className="row" style={{ gap: 10 }}>
          <span style={{ fontSize: 14, opacity: 0.85 }}>{email}</span>
          <button className="btn-soft" onClick={() => supabaseBrowser().auth.signOut()}>Sign out</button>
        </div>
      </div>
    </header>
  );
}
