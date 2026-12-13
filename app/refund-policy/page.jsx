import LegalPage from "@/components/marketing/LegalPage";

export const metadata = { title: "Cancellation & refund policy · Paytoken" };

export default function Refunds() {
  return (
    <LegalPage title="Cancellation & refund policy" updated="13 December 2026">
      <h2>Orders at a shop</h2>
      <ul>
        <li><strong>Payment taken but no token shown?</strong> Wait a minute and refresh the order page: confirmations can be slow. If it still fails, show the payment to the shop counter.</li>
        <li><strong>Money deducted but the payment failed:</strong> banks usually return it automatically within 5–7 working days.</li>
        <li><strong>Item not available, or a wrong order:</strong> the shop will replace it or refund you. Refunds go back to the same UPI account or card.</li>
        <li>Food and drinks that have been handed over can't be cancelled.</li>
      </ul>
      <h2>Shop subscriptions</h2>
      <p>Cancellation and refund terms for a shop's Paytoken plan are agreed in writing with the shop before it starts.</p>
      <h2>Need help?</h2>
      <p>Contact us from the <a href="/contact">contact page</a> with your shop name, token number and payment reference.</p>
    </LegalPage>
  );
}
