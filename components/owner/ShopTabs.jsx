"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { hasFeature } from "@/lib/features";

export default function ShopTabs({ shop }) {
  const path = usePathname();
  const tabs = [
    ["kot", "KOT screen"],
    ["menu", "Menu"],
    ["qr", "Shop QR"],
    ...(hasFeature(shop, "tables") ? [["tables", "Tables"]] : []),
    ["report", "Sales report"],
  ];
  return (
    <div className="no-print" style={{ marginBottom: 20 }}>
      <Link href="/dashboard" className="muted" style={{ fontSize: 14 }}>← All shops</Link>
      <h1 style={{ fontSize: 30, margin: "6px 0 12px" }}>{shop.name}</h1>
      <nav className="tabs">
        {tabs.map(([slug, label]) => {
          const href = `/dashboard/${shop.id}/${slug}`;
          return <Link key={slug} href={href} aria-current={path === href ? "page" : undefined}>{label}</Link>;
        })}
      </nav>
    </div>
  );
}
