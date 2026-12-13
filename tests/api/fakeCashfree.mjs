// Fake Cashfree: tests set globalThis.cashfreeStatus[orderId] = { status, amount }.
globalThis.cashfreeStatus ||= {};
export const cashfreeConfigured = () => true;
export const createCashfreeOrder = async () => ({ paymentSessionId: "session_test" });
export const getCashfreeOrder = async (id) => globalThis.cashfreeStatus[id] || { status: "ACTIVE", amount: 0, ref: "" };
export const toCashfreeOrderId = (id) => "NK" + id.replace(/-/g, "");
export const fromCashfreeOrderId = (id) => {
  const hex = typeof id === "string" && /^NK[0-9a-f]{32}$/i.test(id) ? id.slice(2) : null;
  return hex && `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
};
export const verifyCashfreeSignature = (raw, ts, sig) => sig === "valid-signature";
