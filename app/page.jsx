import Link from "next/link";
import Hero from "@/components/marketing/Hero";
import Versus from "@/components/marketing/Versus";
import LossCalculator from "@/components/marketing/LossCalculator";
import Features from "@/components/marketing/Features";
import Faq from "@/components/marketing/Faq";
import DemoForm from "@/components/marketing/DemoForm";

export const metadata = {
  title: "Paytoken · Pay first. Collect with a token. No more khata.",
  description:
    "QR ordering for tea stalls, tiffin centres and street food shops. Customers scan, pay by UPI and get a token. Stop khata losses and rush-hour chaos.",
};

// Paytoken sales website.
export default function Home() {
  return (
    <>
      <header className="mk-nav">
        <div className="wrap">
          <Link href="/" className="mk-logo">Pay<span>token</span></Link>
          <nav aria-label="Sections">
            <a href="#why">Why</a>
            <a href="#calculator">Khata calculator</a>
            <a href="#how">How it works</a>
            <a href="#faq">FAQ</a>
          </nav>
          <div className="row" style={{ gap: 8 }}>
            <Link href="/dashboard" className="btn" style={{ minHeight: 40, color: "#fff" }}>Shop login</Link>
            <a href="#demo" className="btn btn-tur" style={{ minHeight: 40 }}>Free demo</a>
          </div>
        </div>
      </header>
      <main>
        <Hero />
        <Versus />
        <LossCalculator />
        <Features />
        <Faq />
        <DemoForm />
      </main>
      <footer className="mk-foot">
        <div className="wrap row" style={{ justifyContent: "space-between" }}>
          <span><strong>Paytoken</strong> · Pay first. Collect with a token.</span>
          <span>© {new Date().getFullYear()} Paytoken</span>
        </div>
      </footer>
    </>
  );
}
