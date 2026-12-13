import PageShell from "@/components/site/PageShell";
import Features from "@/components/marketing/Features";
import NextSteps from "@/components/site/NextSteps";

export const metadata = { title: "Features · Paytoken", description: "Everything Paytoken does: pay-first QR ordering, tokens, live KOT, wait timer, sales reports, WhatsApp summaries and more." };

export default function FeaturesPage() {
  return (
    <PageShell title="Everything your counter needs" sub="Built for tea stalls, tiffin centres and busy street shops. Every feature here works today.">
      <Features />
      <NextSteps hide={["/features"]} />
    </PageShell>
  );
}
