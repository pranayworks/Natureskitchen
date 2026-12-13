// Paytoken website settings.
export const BRAND = "Paytoken";
export const DEMO_SHOP_ID = process.env.NEXT_PUBLIC_DEMO_SHOP_ID || "84e7d2ec-c865-4131-b23f-87ce92be280f";

// Your sales WhatsApp number with country code, digits only, e.g. 919876543210.
// Set NEXT_PUBLIC_SALES_WHATSAPP in Vercel; the WhatsApp buttons stay hidden until then.
export const SALES_WHATSAPP = (process.env.NEXT_PUBLIC_SALES_WHATSAPP || "").replace(/\D/g, "");
export const whatsappSalesLink = (text) =>
  SALES_WHATSAPP ? `https://wa.me/${SALES_WHATSAPP}?text=${encodeURIComponent(text)}` : "";

// Business details shown in the footer and legal pages. Set these in Vercel
// (NEXT_PUBLIC_COMPANY_*). Anything left empty is simply not shown.
export const COMPANY = {
  name: process.env.NEXT_PUBLIC_COMPANY_NAME || "Paytoken",
  address: process.env.NEXT_PUBLIC_COMPANY_ADDRESS || "",
  city: process.env.NEXT_PUBLIC_COMPANY_CITY || "Hyderabad, Telangana",
  email: process.env.NEXT_PUBLIC_COMPANY_EMAIL || "",
  phone: (process.env.NEXT_PUBLIC_COMPANY_PHONE || "").replace(/[^\d+]/g, ""),
  instagram: process.env.NEXT_PUBLIC_INSTAGRAM_URL || "",
  youtube: process.env.NEXT_PUBLIC_YOUTUBE_URL || "",
  site: (process.env.NEXT_PUBLIC_SITE_URL || "https://natureskitchen.vercel.app").replace(/\/+$/, ""),
};
