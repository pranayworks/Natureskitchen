import Link from "next/link";
import SiteFooter from "./SiteFooter";

// Shared layout for Privacy, Terms, Refunds and Contact pages.
export default function LegalPage({ title, updated, children }) {
  return (
    <>
      <header className="mk-nav">
        <div className="wrap">
          <Link href="/" className="mk-logo">Pay<span>token</span></Link>
          <Link href="/#demo" className="btn btn-tur" style={{ minHeight: 40 }}>Free demo</Link>
        </div>
      </header>
      <main className="wrap mk-legal">
        <h1>{title}</h1>
        {updated && <p className="muted">Last updated: {updated}</p>}
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
