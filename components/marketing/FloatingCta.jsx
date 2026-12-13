import { whatsappSalesLink } from "@/lib/site";

// Always-visible help: a WhatsApp bubble, and on phones a "Book free demo" bar.
export default function FloatingCta() {
  const wa = whatsappSalesLink("Hi Paytoken! I saw your website and want to know more.");
  return (
    <>
      {wa && <a href={wa} target="_blank" rel="noreferrer" className="mk-wa" aria-label="Chat with Paytoken on WhatsApp">💬</a>}
      <div className="mk-mobile-cta">
        <a href="/#live-demo" className="btn btn-soft">Try demo</a>
        <a href="/#demo" className="btn btn-red">Book free demo</a>
      </div>
    </>
  );
}
