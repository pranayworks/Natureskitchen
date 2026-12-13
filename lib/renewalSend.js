import "server-only";
import { sendTemplate } from "@/lib/whatsapp";
import { COMPANY } from "@/lib/site";
import { niceDate } from "@/lib/renewal";

// Template "paytoken_plan_renewal" (or WHATSAPP_RENEWAL_TEMPLATE) with 4 values:
// {{1}} shop name, {{2}} plan end date, {{3}} amount, {{4}} how to pay / contact.
export async function sendRenewal(shop) {
  const template = process.env.WHATSAPP_RENEWAL_TEMPLATE || "paytoken_plan_renewal";
  const amount = shop.plan_amount ? `Rs. ${Number(shop.plan_amount).toLocaleString("en-IN")}` : "your plan amount";
  const contact = COMPANY.phone || process.env.NEXT_PUBLIC_SALES_WHATSAPP || "this number";
  return sendTemplate(shop.owner_phone, template, [shop.name, niceDate(shop.paid_until), amount, contact]);
}
