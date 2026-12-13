"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PRODUCTS, STATUS } from "@/lib/products";

const LINKS = [
  ["/features", "Features"],
  ["/why-paytoken", "Why Paytoken"],
  ["/pricing", "Pricing"],
  ["/roadmap", "Roadmap"],
  ["/about", "About"],
];

// Website menu bar: links to each page, a Products dropdown, and a phone menu.
export default function SiteHeader() {
  const path = usePathname();
  const [menu, setMenu] = useState(false);
  const [products, setProducts] = useState(false);
  const ref = useRef(null);

  useEffect(() => { setMenu(false); setProducts(false); }, [path]);
  useEffect(() => {
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setProducts(false); };
    const esc = (e) => { if (e.key === "Escape") { setProducts(false); setMenu(false); } };
    document.addEventListener("click", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("click", close); document.removeEventListener("keydown", esc); };
  }, []);

  const productList = (
    <ul className="prod-list">
      {PRODUCTS.map((p) => (
        <li key={p.key}>
          <Link href={p.href || `/roadmap#${p.key}`}>
            <span aria-hidden="true" className="prod-icon">{p.icon}</span>
            <span><strong>{p.name}</strong> <span className={`pill s-${p.status}`}>{STATUS[p.status]}</span><br /><small>{p.line}</small></span>
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <header className="mk-nav">
      <div className="wrap">
        <Link href="/" className="mk-logo">Pay<span>token</span></Link>
        <nav aria-label="Main" className="nav-desktop" ref={ref}>
          <div className="nav-drop">
            <button type="button" aria-expanded={products} onClick={(e) => { e.stopPropagation(); setProducts((v) => !v); }}>
              Products <span aria-hidden="true">{products ? "▴" : "▾"}</span>
            </button>
            {products && <div className="drop-panel">{productList}</div>}
          </div>
          {LINKS.map(([href, label]) => <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>{label}</Link>)}
        </nav>
        <div className="row" style={{ gap: 8 }}>
          <Link href="/dashboard" className="btn nav-login" style={{ minHeight: 40, color: "#fff" }}>Shop login</Link>
          <a href="/#demo" className="btn btn-tur" style={{ minHeight: 40 }}>Free demo</a>
          <button type="button" className="nav-burger" aria-label="Menu" aria-expanded={menu} onClick={() => setMenu((v) => !v)}>{menu ? "✕" : "☰"}</button>
        </div>
      </div>
      {menu && (
        <nav aria-label="Main" className="nav-mobile">
          {LINKS.map(([href, label]) => <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>{label}</Link>)}
          <Link href="/#live-demo">Live demo</Link>
          <Link href="/refer">Refer a shop</Link>
          <Link href="/contact">Contact</Link>
          <Link href="/dashboard">Shop login</Link>
          <div className="nav-mobile-products"><strong>Products</strong>{productList}</div>
        </nav>
      )}
    </header>
  );
}
