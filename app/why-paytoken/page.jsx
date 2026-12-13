import PageShell from "@/components/site/PageShell";
import Different from "@/components/marketing/Different";
import Trust from "@/components/marketing/Trust";
import Proof from "@/components/marketing/Proof";
import NextSteps from "@/components/site/NextSteps";
import { getPublicStats, getTestimonials, getShowcaseShops } from "@/lib/publicData";

export const metadata = { title: "Why Paytoken · Paytoken", description: "How Paytoken compares with UPI QR stickers and billing software, and how it keeps your money safe." };
export const revalidate = 300;

export default async function WhyPage() {
  const [stats, testimonials, shops] = await Promise.all([getPublicStats(), getTestimonials(), getShowcaseShops()]);
  return (
    <PageShell title="Why Paytoken?" sub="Made for street shops, not restaurants. Safe for your money. Personal support in your language.">
      <Different />
      <Trust />
      <Proof stats={stats} testimonials={testimonials} shops={shops} />
      <NextSteps hide={["/why-paytoken"]} />
    </PageShell>
  );
}
