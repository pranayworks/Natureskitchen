import Hero from "@/components/marketing/Hero";
import Versus from "@/components/marketing/Versus";
import ShopTypePicker from "@/components/marketing/ShopTypePicker";
import LiveDemo from "@/components/marketing/LiveDemo";
import Proof from "@/components/marketing/Proof";
import DemoForm from "@/components/marketing/DemoForm";
import PageShell from "@/components/site/PageShell";
import NextSteps from "@/components/site/NextSteps";
import { getPublicStats, getTestimonials, getShowcaseShops } from "@/lib/publicData";
import { getPlans } from "@/lib/plansData";

export const metadata = {
  title: "Paytoken · Pay first. Collect with a token. No more khata.",
  description:
    "QR ordering for tea stalls, tiffin centres and street food shops. Customers scan, pay by UPI and get a token. Stop khata losses and rush-hour chaos.",
};

// Refresh live numbers, testimonials and shop names every minute (and at once when the team edits them).
export const revalidate = 60;

// Home: the short version. Details live on their own pages (see the menu bar).
export default async function Home() {
  const [stats, testimonials, shops, { plans }] = await Promise.all([getPublicStats(), getTestimonials(), getShowcaseShops(), getPlans({ website: true })]);
  return (
    <PageShell>
      <Hero />
      <Versus />
      <ShopTypePicker />
      <LiveDemo />
      <Proof stats={stats} testimonials={testimonials} shops={shops} />
      <NextSteps />
      <DemoForm plans={plans} />
    </PageShell>
  );
}
