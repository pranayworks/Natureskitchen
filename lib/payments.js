import "server-only";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getPaymentStatus } from "@/lib/phonepe";

// Marks an order paid and returns its token. Safe to call twice: the database
// function only gives a token the first time.
export async function markPaid(orderId, mode, ref) {
  const { data, error } = await supabaseAdmin().rpc("mark_order_paid", { p_order_id: orderId, p_mode: mode, p_ref: ref });
  if (error) throw error;
  return data;
}

// Confirms a PhonePe payment with PhonePe itself (never trusts the redirect or
// the webhook body alone) and checks the amount before giving a token.
export async function confirmPhonePe(order) {
  if (order.status !== "awaiting_payment") return order.token;
  const status = await getPaymentStatus(order.id);
  if (status.state !== "COMPLETED") return null;
  if (status.amountPaise !== order.amount * 100) throw new Error("Paid amount does not match the order");
  return markPaid(order.id, "phonepe", status.transactionId);
}
