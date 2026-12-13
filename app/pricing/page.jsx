import PageShell from "@/components/site/PageShell";
import LossCalculator from "@/components/marketing/LossCalculator";
import Pricing from "@/components/marketing/Pricing";
import Faq from "@/components/marketing/Faq";
import NextSteps from "@/components/site/NextSteps";

export const metadata = { title: "Pricing · Paytoken", description: "Simple, fair pricing made for your shop. Use the khata calculator to see what you lose today." };

export default function PricingPage() {
  return (
    <PageShell title="Pricing" sub="A plan made for your shop's size. First, see what khata is costing you today.">
      <LossCalculator />
      <Pricing />
      <Faq />
      <NextSteps hide={["/pricing"]} />
    </PageShell>
  );
}
