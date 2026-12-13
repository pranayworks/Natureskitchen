import { LOGO, ICON, BRAND_COLORS as C } from "@/lib/brand";

// The Paytoken logo. variant: "onRed" (white "Pay", default), "onLight" (red "Pay"), "onDark" (white "Pay"),
// "black" / "white" (one colour). Set height; the width follows.
const VARIANTS = {
  onRed: { pay: "#FFFFFF", pill: C.yellow, token: C.ink },
  onDark: { pay: "#FFFFFF", pill: C.yellow, token: C.ink },
  onLight: { pay: C.red, pill: C.yellow, token: C.ink },
  black: { pay: C.ink, pill: C.ink, token: "#FFFFFF" },
  white: { pay: "#FFFFFF", pill: "#FFFFFF", token: C.red },
};

export default function Logo({ variant = "onRed", height = 28, title = "Paytoken", className, style }) {
  const v = VARIANTS[variant] || VARIANTS.onRed;
  const p = LOGO.pill;
  return (
    <svg viewBox={`0 0 ${LOGO.w} ${LOGO.h}`} height={height} width={(height * LOGO.w) / LOGO.h} role="img" aria-label={title}
      className={className} style={{ display: "block", flex: "none", ...style }}>
      <path d={LOGO.pay} fill={v.pay} />
      <rect x={p.x} y={p.y} width={p.w} height={p.h} rx={p.r} fill={v.pill} />
      <path d={LOGO.token} fill={v.token} />
    </svg>
  );
}

// Square app icon: "P" with a yellow token badge on red.
export function LogoIcon({ size = 32, title = "Paytoken", rounded = true, style }) {
  const b = ICON.badge;
  return (
    <svg viewBox="0 0 512 512" width={size} height={size} role="img" aria-label={title} style={{ display: "block", flex: "none", ...style }}>
      <rect width="512" height="512" rx={rounded ? 112 : 0} fill={C.red} />
      <path d={ICON.P} fill="#FFFFFF" />
      <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={b.r} fill={C.yellow} />
      <path d={ICON.t} fill={C.ink} />
    </svg>
  );
}

// "by Paytoken" under the shop name on customer screens. Opens the Paytoken website in a new tab,
// so the customer never loses their menu or token.
export function ByPaytoken({ onRed = false, label = "by" }) {
  return (
    <a href="/?ref=menu" target="_blank" rel="noopener" className={`by-paytoken${onRed ? " on-red" : ""}`} aria-label="by Paytoken (opens the Paytoken website)">
      <span>{label}</span> <Logo variant={onRed ? "onRed" : "onLight"} height={onRed ? 18 : 16} title="" />
    </a>
  );
}

// Bottom of customer screens: a soft invitation for other shop owners.
export function PoweredBy({ text = "Own a shop? Get QR ordering like this" }) {
  return (
    <a href="/?ref=menu-footer" target="_blank" rel="noopener" className="powered-by">
      <LogoIcon size={22} title="" /> <span>{text} →</span>
    </a>
  );
}
