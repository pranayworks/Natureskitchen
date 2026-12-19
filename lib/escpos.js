// Turns receipt lines (lib/receipt.js) into ESC/POS bytes for 58 mm and 80 mm thermal printers.
// Plain text when every character is English; otherwise (Telugu, Hindi, ₹) the slip is drawn as a picture.

export const COLS = { 58: 32, 80: 48 };
export const DOTS = { 58: 384, 80: 576 };
const ESC = 0x1b, GS = 0x1d;
const INIT = [ESC, 0x40];
const CUT = [GS, 0x56, 0x42, 0x00]; // feed and partial cut (ignored by printers without a cutter)

export const isPlain = (s) => /^[\x20-\x7e]*$/.test(s);
const lineText = (l) => [l.text, l.left, l.right].filter((v) => v != null).join("");
export const needsPicture = (lines) => lines.some((l) => !isPlain(lineText(l)));

function wrap(s, width) {
  const out = [];
  let rest = String(s);
  while (rest.length > width) {
    let cut = rest.lastIndexOf(" ", width);
    if (cut <= 0) cut = width;
    out.push(rest.slice(0, cut));
    rest = rest.slice(cut).replace(/^ /, "");
  }
  out.push(rest);
  return out;
}

// Left text and right text on one line; long left text wraps above.
export function pair(left, right, width) {
  const r = String(right ?? "");
  const room = width - r.length - 1;
  const parts = wrap(left, Math.max(8, room));
  const last = parts.pop();
  return [...parts, last + " ".repeat(Math.max(1, width - last.length - r.length)) + r];
}

export function textBytes(lines, paper = 58) {
  const width = COLS[paper] || 32;
  const out = [...INIT];
  const put = (s) => { for (const ch of s) out.push(ch.charCodeAt(0) & 0x7f); out.push(0x0a); };
  for (const l of lines) {
    if (l.feed) { out.push(ESC, 0x64, l.feed); continue; }
    if (l.rule) { out.push(ESC, 0x61, 0); put("-".repeat(width)); continue; }
    const w = l.big ? Math.floor(width / 2) : width;
    out.push(ESC, 0x61, l.align === "center" ? 1 : l.align === "right" ? 2 : 0);
    out.push(ESC, 0x45, l.bold ? 1 : 0);
    out.push(GS, 0x21, l.big ? 0x11 : 0x00);
    const rows = l.left != null ? pair(l.left, l.right, w) : wrap(l.text ?? "", w);
    rows.forEach(put);
    out.push(GS, 0x21, 0x00, ESC, 0x45, 0);
  }
  out.push(ESC, 0x61, 0, ...CUT);
  return Uint8Array.from(out);
}

// 1-bit picture (rows of black/white) → GS v 0 raster command.
export function rasterBytes(bits, widthDots, height) {
  const bw = Math.ceil(widthDots / 8);
  const out = [...INIT, GS, 0x76, 0x30, 0, bw & 0xff, bw >> 8, height & 0xff, height >> 8];
  for (let y = 0; y < height; y++) for (let x = 0; x < bw; x++) {
    let b = 0;
    for (let k = 0; k < 8; k++) { const px = x * 8 + k; if (px < widthDots && bits[y * widthDots + px]) b |= 0x80 >> k; }
    out.push(b);
  }
  out.push(ESC, 0x64, 3, ...CUT);
  return Uint8Array.from(out);
}

// Browser only: draws the lines on a canvas and turns them into raster bytes.
export function pictureBytes(lines, paper = 58) {
  const W = DOTS[paper] || 384;
  const base = paper === 80 ? 24 : 20;
  const pad = 4;
  const measure = document.createElement("canvas").getContext("2d");
  const font = (l) => `${l.bold ? "700" : "400"} ${l.big ? base * 1.6 : base}px "Noto Sans Telugu", "Noto Sans", sans-serif`;
  const rows = []; // { y, draw(ctx) }
  let y = 8; // room above the first line for tall letters
  const wrapPx = (s, f, max) => {
    measure.font = f;
    const words = String(s).split(" "), out = [];
    let cur = "";
    for (const wd of words) { const t = cur ? cur + " " + wd : wd; if (measure.measureText(t).width > max && cur) { out.push(cur); cur = wd; } else cur = t; }
    out.push(cur);
    return out;
  };
  for (const l of lines) {
    if (l.feed) { y += l.feed * base; continue; }
    if (l.rule) { const yy = y + base / 2; rows.push((c) => { c.setLineDash([6, 4]); c.beginPath(); c.moveTo(pad, yy); c.lineTo(W - pad, yy); c.stroke(); c.setLineDash([]); }); y += base; continue; }
    const f = font(l), h = Math.round((l.big ? base * 1.6 : base) * 1.3);
    if (l.left != null) {
      measure.font = f;
      const rw = measure.measureText(String(l.right ?? "")).width;
      const parts = wrapPx(l.left, f, W - pad * 2 - rw - 10);
      parts.forEach((p, i) => { const yy = y; rows.push((c) => { c.font = f; c.textAlign = "left"; c.fillText(p, pad, yy); if (i === parts.length - 1) { c.textAlign = "right"; c.fillText(String(l.right ?? ""), W - pad, yy); } }); y += h; });
    } else {
      for (const p of wrapPx(l.text ?? "", f, W - pad * 2)) {
        const yy = y; const a = l.align || "left";
        rows.push((c) => { c.font = f; c.textAlign = a; c.fillText(p, a === "center" ? W / 2 : a === "right" ? W - pad : pad, yy); });
        y += h;
      }
    }
  }
  const H = Math.ceil(y) + 4;
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const c = cv.getContext("2d");
  c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
  c.fillStyle = "#000"; c.strokeStyle = "#000"; c.lineWidth = 2; c.textBaseline = "top";
  rows.forEach((d) => d(c));
  const px = c.getImageData(0, 0, W, H).data;
  const bits = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) bits[i] = px[i * 4] + px[i * 4 + 1] + px[i * 4 + 2] < 384 ? 1 : 0;
  return rasterBytes(bits, W, H);
}

export const receiptBytes = (lines, paper) => (needsPicture(lines) ? pictureBytes(lines, paper) : textBytes(lines, paper));
