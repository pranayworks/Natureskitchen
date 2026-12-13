import Link from "next/link";
import Hero from "@/components/marketing/Hero";
import Versus from "@/components/marketing/Versus";
import ShopTypePicker from "@/components/marketing/ShopTypePicker";
import LiveDemo from "@/components/marketing/LiveDemo";
import LossCalculator from "@/components/marketing/LossCalculator";
import Features from "@/components/marketing/Features";
import Different from "@/components/marketing/Different";
import Proof from "@/components/marketing/Proof";
import Trust from "@/components/marketing/Trust";
import Pricing from "@/components/marketing/Pricing";
import Faq from "@/components/marketing/Faq";
import DemoForm from "@/components/marketing/DemoForm";
import ReferForm from "@/components/marketing/ReferForm";
import SiteFooter from "@/components/marketing/SiteFooter";
import FloatingCta from "@/components/marketing/FloatingCta";
import { getPublicStats, getTestimonials, getShowcaseShops } from "@/lib/publicData";

export const metadata = {
  title: "Paytoken · Pay first. Collect with a token. No more khata.",
  description:
    "QR ordering for tea stalls, tiffin centres and street food shops. Customers scan, pay by UPI and get a token. Stop khata losses and rush-hour chaos.",
};

// Refresh live numbers, testimonials and shop names every 5 minutes.
export const revalidate = 300;

// Paytoken sales website.
export default async function Home() {
  const [stats, testimonials, shops] = await Promise.all([getPublicStats(), getTestimonials(), getShowcaseShops()]);
  return (
    <>
      <header className="mk-nav">
        <div className="wrap">
          <Link href="/" className="mk-logo">Pay<span>token</span></Link>
          <nav aria-label="Sections">
            <a href="#why">Why</a>
            <a href="#live-demo">Live demo</a>
            <a href="#calculator">Khata calculator</a>
            <a href="#features">Features</a>
            <a href="#different">Why us</a>
            <a href="#pricing">Pricing</a>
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
        <ShopTypePicker />
        <LiveDemo />
        <LossCalculator />
        <Features />
        <Different />
        <Proof stats={stats} testimonials={testimonials} shops={shops} />
        <Trust />
        <Pricing />
        <Faq />
        <DemoForm />
        <ReferForm />
      </main>
      <SiteFooter />
      <FloatingCta />
    </>
  );
}
