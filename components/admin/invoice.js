"use client";
import { supabaseBrowser } from "@/lib/supabaseBrowser";

// Downloads the PDF bill for a client payment. On phones that can share files,
// it opens the share sheet instead, so the bill can go straight to the owner on WhatsApp.
export async function getInvoice(paymentId, { share = false } = {}) {
  const { data } = await supabaseBrowser().auth.getSession();
  const r = await fetch(`/api/admin/invoice?id=${encodeURIComponent(paymentId)}`, { headers: { Authorization: `Bearer ${data.session?.access_token || ""}` } });
  if (!r.ok) {
    const j = await r.json().catch(() => ({}));
    throw new Error(j.error || "Could not make the invoice");
  }
  const name = (r.headers.get("content-disposition") || "").match(/filename="([^"]+)"/)?.[1] || "invoice.pdf";
  const blob = await r.blob();
  const file = new File([blob], name, { type: "application/pdf" });
  if (share && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); return "shared"; } catch (e) { if (e?.name === "AbortError") return "cancelled"; }
  }
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return "downloaded";
}
