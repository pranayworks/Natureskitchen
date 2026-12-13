import Link from "next/link";

// Tabs across the Paytoken team pages.
export default function AdminNav({ current }) {
  const tabs = [["/admin/clients", "🏪 Clients"], ["/admin/leads", "📞 Demo requests"], ["/admin/testimonials", "⭐ Testimonials"]];
  return (
    <nav className="tabs" aria-label="Team pages" style={{ marginBottom: 4 }}>
      {tabs.map(([href, label]) => <Link key={href} href={href} aria-current={current === href ? "page" : undefined}>{label}</Link>)}
    </nav>
  );
}
