import "server-only";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { COMPANY } from "@/lib/site";
import { invoiceNo, niceDate } from "@/lib/renewal";
import { LOGO, BRAND_COLORS } from "@/lib/brand";

// The built-in PDF fonts have no ₹ sign, so amounts print as "Rs. 1,499".
const money = (n) => `Rs. ${Number(n || 0).toLocaleString("en-IN")}`;
// Keep only characters the built-in font can print (drops emoji, Telugu etc. instead of crashing).
const safe = (s) => String(s ?? "").replace(/₹/g, "Rs. ").replace(/[^\x20-\x7E -ÿ]/g, "").trim();

const hex = (h) => rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);
const RED = hex(BRAND_COLORS.redDeep);
const roundRect = (x, y, w, h, r) => `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
const INK = rgb(0.13, 0.07, 0.05);
const MUTED = rgb(0.45, 0.38, 0.35);
const LINE = rgb(0.9, 0.85, 0.8);

// Builds the PDF bill for one client payment. Returns the file bytes.
export async function invoicePdf({ payment, shop, ownerEmail = "" }) {
  const pdf = await PDFDocument.create();
  const no = invoiceNo(payment);
  pdf.setTitle(`Invoice ${no}`);
  pdf.setAuthor(safe(COMPANY.name));
  const page = pdf.addPage([595.28, 841.89]); // A4
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const W = 595.28, L = 50, R = W - 50;
  let y = 790;

  const text = (s, x, yy, { size = 10, f = font, color = INK, right = false } = {}) => {
    const str = safe(s);
    const w = f.widthOfTextAtSize(str, size);
    page.drawText(str, { x: right ? x - w : x, y: yy, size, font: f, color });
  };
  const line = (yy) => page.drawLine({ start: { x: L, y: yy }, end: { x: R, y: yy }, thickness: 1, color: LINE });

  // Header
  page.drawRectangle({ x: 0, y: 841.89 - 8, width: W, height: 8, color: hex(BRAND_COLORS.red) });
  // Logo, 30pt tall, top-left (drawn from the same shapes as the website logo)
  const s = 30 / LOGO.h, top = y + 24, p = LOGO.pill;
  page.drawSvgPath(LOGO.pay, { x: L, y: top, scale: s, color: hex(BRAND_COLORS.red) });
  page.drawSvgPath(roundRect(p.x, p.y, p.w, p.h, p.r), { x: L, y: top, scale: s, color: hex(BRAND_COLORS.yellow) });
  page.drawSvgPath(LOGO.token, { x: L, y: top, scale: s, color: hex(BRAND_COLORS.ink) });
  y -= 14;
  if (COMPANY.name && COMPANY.name !== "Paytoken") text(COMPANY.name, L, y, { size: 11, f: bold });
  text("INVOICE", R, top - 26, { size: 22, f: bold, right: true });
  y -= 18;
  const from = [COMPANY.address, COMPANY.city, COMPANY.email, COMPANY.phone && `Phone: ${COMPANY.phone}`, process.env.COMPANY_GSTIN && `GSTIN: ${process.env.COMPANY_GSTIN}`].filter(Boolean);
  const meta = [["Invoice no.", no], ["Date", niceDate(payment.paid_on)], ["Status", "PAID"]];
  for (let i = 0; i < Math.max(from.length, meta.length); i++) {
    if (from[i]) text(from[i], L, y, { color: MUTED });
    if (meta[i]) { text(meta[i][0], R - 160, y, { color: MUTED }); text(meta[i][1], R, y, { f: bold, right: true, color: meta[i][1] === "PAID" ? rgb(0.05, 0.5, 0.25) : INK }); }
    y -= 14;
  }

  // Bill to
  y -= 16;
  text("BILL TO", L, y, { size: 9, f: bold, color: MUTED });
  y -= 16;
  text(shop.name, L, y, { size: 13, f: bold });
  y -= 15;
  for (const l of [shop.area, ownerEmail, shop.owner_phone && `Phone: ${shop.owner_phone}`].filter(Boolean)) { text(l, L, y, { color: MUTED }); y -= 14; }

  // Items table
  y -= 18;
  page.drawRectangle({ x: L, y: y - 6, width: R - L, height: 22, color: rgb(1, 0.97, 0.94) });
  text("Description", L + 8, y, { f: bold });
  text("Amount", R - 8, y, { f: bold, right: true });
  y -= 28;
  const plan = payment.kind === "setup" ? "Paytoken setup: QR stand, menu setup and staff training"
    : payment.kind === "other" ? "Paytoken services"
    : shop.plan_name ? `Paytoken ${shop.plan_name} plan` : "Paytoken QR ordering subscription";
  text(plan, L + 8, y, { size: 11 });
  text(money(payment.amount), R - 8, y, { size: 11, right: true });
  y -= 14;
  if (payment.period_from && payment.period_to) { text(`Service period: ${niceDate(payment.period_from)} to ${niceDate(payment.period_to)}`, L + 8, y, { color: MUTED }); y -= 14; }
  if (payment.note) { text(`Note: ${payment.note}`.slice(0, 95), L + 8, y, { color: MUTED }); y -= 14; }
  y -= 6;
  line(y);
  y -= 22;
  text("Total paid", R - 140, y, { size: 12, f: bold });
  text(money(payment.amount), R - 8, y, { size: 12, f: bold, right: true });
  y -= 16;
  text(`Paid by ${payment.method || "UPI"} on ${niceDate(payment.paid_on)}`, R - 8, y, { color: MUTED, right: true });

  // Footer
  y -= 50;
  line(y);
  y -= 18;
  text("Thank you for using Paytoken.", L, y, { f: bold });
  y -= 14;
  text("This is a computer-generated invoice and does not need a signature.", L, y, { size: 9, color: MUTED });
  if (COMPANY.site) { y -= 13; text(COMPANY.site.replace(/^https?:\/\//, ""), L, y, { size: 9, color: MUTED }); }

  return pdf.save();
}
