"use client";
import { useOwner } from "@/components/owner/useOwner";
import OwnerHeader from "@/components/owner/OwnerHeader";
import { supabaseConfigured } from "@/lib/supabaseBrowser";

function NotSetUp() {
  return (
    <main className="wrap" style={{ padding: 40, maxWidth: 560 }}>
      <h1 style={{ fontSize: 26 }}>Almost there</h1>
      <p>This site isn&apos;t connected to its database yet. In Vercel → Settings → Environment Variables, add
        <code> NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, then Redeploy.</p>
    </main>
  );
}

export default function DashboardLayout({ children }) {
  if (!supabaseConfigured) return <NotSetUp />;
  return <Signed>{children}</Signed>;
}

function Signed({ children }) {
  const user = useOwner();
  if (!user) return <main className="wrap" style={{ padding: 40 }}><p className="muted">Loading…</p></main>;
  return (
    <>
      <OwnerHeader email={user.email} />
      <main className="wrap" style={{ padding: "24px 16px 60px" }}>{children}</main>
    </>
  );
}
