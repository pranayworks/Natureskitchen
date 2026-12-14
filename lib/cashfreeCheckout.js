"use client";

// Loads Cashfree's checkout script and opens the payment page in the same tab.
// After paying, Cashfree sends the customer back to the token page (return_url).
let loading;
function loadSdk() {
  if (window.Cashfree) return Promise.resolve(window.Cashfree);
  loading ||= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://sdk.cashfree.com/js/v3/cashfree.js";
    s.onload = () => resolve(window.Cashfree);
    s.onerror = () => { loading = null; reject(new Error("Could not load the payment page. Check your internet and try again.")); };
    document.head.appendChild(s);
  });
  return loading;
}

export async function openCashfreeCheckout({ paymentSessionId, env }) {
  const Cashfree = await loadSdk();
  const cashfree = Cashfree({ mode: env === "production" ? "production" : "sandbox" });
  return cashfree.checkout({ paymentSessionId, redirectTarget: "_self" });
}

// Opens Cashfree's AutoPay approval page (UPI AutoPay / eNACH / card) for the shop's Paytoken plan.
export async function openAutopayCheckout({ sessionId, env }) {
  const Cashfree = await loadSdk();
  const cashfree = Cashfree({ mode: env === "production" ? "production" : "sandbox" });
  return cashfree.subscriptionsCheckout({ subsSessionId: sessionId, redirectTarget: "_self" });
}
