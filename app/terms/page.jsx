import LegalPage from "@/components/marketing/LegalPage";
import { COMPANY } from "@/lib/site";

export const metadata = { title: "Terms of service · Paytoken" };

export default function Terms() {
  return (
    <LegalPage title="Terms of service" updated="13 December 2026">
      <p>These terms are between {COMPANY.name} (&quot;Paytoken&quot;) and anyone who uses the Paytoken website, ordering pages or shop dashboard.</p>
      <h2>For customers</h2>
      <ul>
        <li>Your order is with the shop. The shop sets the menu and prices, makes the food or drink, and is responsible for it.</li>
        <li>An order is confirmed only after payment succeeds. Your token number is valid only at that shop, on that day.</li>
        <li>For a problem with an order, speak to the shop first. See our <a href="/refund-policy">cancellation &amp; refund policy</a>.</li>
      </ul>
      <h2>For shop owners</h2>
      <ul>
        <li>You are responsible for your menu, prices, stock and the quality of what you sell, and for following the law (including rules on what can be sold online).</li>
        <li>Keep your login safe. Actions taken from your account are treated as yours.</li>
        <li>Your plan, price and payment terms are agreed with you in writing before you start.</li>
        <li>Don't use Paytoken for anything illegal, or to mislead customers.</li>
      </ul>
      <h2>The service</h2>
      <p>We work hard to keep Paytoken running, but internet, phone or payment-partner problems can happen. Keep a way to take orders at the counter. We may update the service to make it better or safer.</p>
      <h2>Contact</h2>
      <p>Questions about these terms? See our <a href="/contact">contact page</a>. These terms follow the laws of India; courts in {COMPANY.city.split(",")[0]} have jurisdiction.</p>
    </LegalPage>
  );
}
