import { planState } from "@/lib/dates";
import { whatsappSalesLink } from "@/lib/site";

// Tells the owner when their Paytoken plan is paused or about to run out.
export default function PlanNotice({ shop }) {
  const state = planState(shop.paid_until);
  const date = shop.paid_until ? new Date(`${shop.paid_until}T12:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "";
  const wa = whatsappSalesLink(`Hi Paytoken, this is ${shop.name}. I'd like to renew my plan.`);
  let text = "";
  if (shop.suspended) text = "⏸️ Your Paytoken plan is paused, so customers can't order by QR right now. Contact us to continue.";
  else if (state === "overdue") text = `⚠️ Your Paytoken plan ended on ${date}. Please renew to keep QR orders running.`;
  else if (state === "due" && shop.autopay_status === "ACTIVE") return null; // AutoPay will pay it; the plan card shows the date
  else if (state === "due") text = `🔔 Your Paytoken plan renews on ${date}.`;
  if (!text) return null;
  return (
    <div className="card no-print" role="status" style={{ marginBottom: 14, borderLeft: `6px solid ${shop.suspended || state === "overdue" ? "var(--red)" : "var(--tur)"}`, display: "flex", gap: 12, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}>
      <strong>{text}</strong>
      {wa && <a className="btn" href={wa} target="_blank" rel="noreferrer" style={{ background: "#25d366", color: "#08321a" }}>WhatsApp us</a>}
    </div>
  );
}
