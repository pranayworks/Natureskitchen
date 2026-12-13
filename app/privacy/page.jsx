import LegalPage from "@/components/marketing/LegalPage";
import { COMPANY } from "@/lib/site";

export const metadata = { title: "Privacy policy · Paytoken" };

export default function Privacy() {
  return (
    <LegalPage title="Privacy policy" updated="13 December 2026">
      <p>{COMPANY.name} (&quot;Paytoken&quot;, &quot;we&quot;) runs QR ordering for shops. This page explains what we collect and why.</p>
      <h2>Customers who order at a shop</h2>
      <ul>
        <li><strong>What we keep:</strong> the items you ordered, the amount, the time, your token number and the payment reference. If the payment method needs it, your mobile number.</li>
        <li><strong>Why:</strong> to make your order, confirm your payment, and let the shop hand it over to the right person.</li>
        <li><strong>Feedback:</strong> if you give 👍/👎 or a short note, the shop sees it.</li>
        <li><strong>Payments:</strong> are processed by our payment partner. We never see or store your UPI PIN, card or bank details.</li>
        <li><strong>Security:</strong> to stop fraud we keep a scrambled (one-way) code made from your network address, never the address itself.</li>
      </ul>
      <h2>Shop owners</h2>
      <p>We keep your login email, shop details, menu, orders and sales reports so the service works. Your sales data is shown only to you and to the Paytoken team when we support you.</p>
      <h2>People who contact us</h2>
      <p>When you book a demo or refer a shop, we keep the name, phone number and details you give us, only to contact you about Paytoken. If someone referred you and you don't want to hear from us, tell us and we'll delete your details.</p>
      <h2>What we don't do</h2>
      <p>We don't sell personal data. We don't use advertising trackers on this website.</p>
      <h2>Your choices</h2>
      <p>You can ask us to see, correct or delete your data{COMPANY.email ? <> by writing to <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a></> : " through our contact page"}.</p>
    </LegalPage>
  );
}
