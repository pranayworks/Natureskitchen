"use client";
import { useOwner } from "@/components/owner/useOwner";
import OwnerHeader from "@/components/owner/OwnerHeader";

export default function DashboardLayout({ children }) {
  const user = useOwner();
  if (!user) return <main className="wrap" style={{ padding: 40 }}><p className="muted">Loading…</p></main>;
  return (
    <>
      <OwnerHeader email={user.email} />
      <main className="wrap" style={{ padding: "24px 16px 60px" }}>{children}</main>
    </>
  );
}
