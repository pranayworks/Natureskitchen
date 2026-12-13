import LegalPage from "@/components/marketing/LegalPage";
import GrievanceContact from "@/components/marketing/GrievanceContact";
import { LEGAL_UPDATED } from "@/lib/site";

export const metadata = { title: "Cancellation & refund policy · Paytoken" };

export default function Refunds() {
  return (
    <LegalPage title="Cancellation & refund policy" updated={LEGAL_UPDATED}>
      <h2>1. Orders at a shop (customers)</h2>
      <ul>
        <li><strong>Paid but no token shown?</strong> Wait a minute and refresh the order page; confirmations can be slow. If it still doesn&apos;t show, show the payment to the shop counter with the payment reference.</li>
        <li><strong>Money deducted but the payment failed:</strong> your bank or UPI app returns it automatically, usually within 5–7 working days.</li>
        <li><strong>Item not available, wrong or missing:</strong> the shop will replace it or refund you. Refunds of online payments go back to the same UPI account, card or bank, usually within 5–7 working days after the shop starts the refund.</li>
        <li><strong>Cancelling:</strong> you can ask the counter to cancel before the shop starts preparing. Food and drinks already made or handed over can&apos;t be cancelled.</li>
        <li><strong>Cash orders:</strong> nothing is charged until you pay at the counter. If you don&apos;t collect and pay, the shop may cancel the order.</li>
        <li>The shop decides refunds for its food and drinks. If a shop doesn&apos;t respond, contact us with the shop name, token number, date and payment reference, and we&apos;ll follow it up.</li>
      </ul>

      <h2>2. Paytoken plans (shop owners)</h2>
      <ul>
        <li>Plans are paid in advance for the period shown on your invoice.</li>
        <li>You can cancel any time. Your plan stays active until the end of the period you paid for, and isn&apos;t renewed after that.</li>
        <li>We don&apos;t refund unused days of a period that has started, except where your written agreement with us says otherwise.</li>
        <li>If Paytoken was unavailable for a long time because of a problem on our side, tell us: we&apos;ll extend your plan or refund the affected days.</li>
        <li>Payment taken twice by mistake is always refunded in full, within 7 working days.</li>
      </ul>

      <h2>3. Need help?</h2>
      <p>Contact us from the <a href="/contact">contact page</a>, or write to our Grievance Officer:</p>
      <GrievanceContact />
    </LegalPage>
  );
}
