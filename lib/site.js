// Paytoken website settings.
export const BRAND = "Paytoken";
export const DEMO_SHOP_ID = process.env.NEXT_PUBLIC_DEMO_SHOP_ID || "84e7d2ec-c865-4131-b23f-87ce92be280f";

// Your sales WhatsApp number with country code, digits only, e.g. 919876543210.
// Set NEXT_PUBLIC_SALES_WHATSAPP in Vercel; the WhatsApp buttons stay hidden until then.
export const SALES_WHATSAPP = (process.env.NEXT_PUBLIC_SALES_WHATSAPP || "").replace(/\D/g, "");
export const whatsappSalesLink = (text) =>
  SALES_WHATSAPP ? `https://wa.me/${SALES_WHATSAPP}?text=${encodeURIComponent(text)}` : "";
