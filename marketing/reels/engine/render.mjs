// Paytoken reel maker: a reel spec (JSON) + one voice clip per scene -> vertical 1080x1920 MP4 with voice.
//
//   node marketing/reels/engine/render.mjs <spec.json> <voiceDir> <out.mp4>
//
// voiceDir holds 1.wav, 2.wav, ... (one per scene, same order as spec.scenes). A missing clip = silent scene.
// Each scene lasts at least its voice + 0.7 s (or its own "min" seconds). Needs ffmpeg, ffprobe and Chrome.
// Scene types: hook, stat, brand, phone, card, list, cta (see STYLE.md for the fields of each).
import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRequire } from "node:module";

const [specPath, voDir, outPath] = process.argv.slice(2);
if (!specPath || !voDir || !outPath) { console.error("usage: render.mjs spec.json voiceDir out.mp4"); process.exit(2); }
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ASSETS = path.resolve(HERE, "../assets");
const spec = JSON.parse(fs.readFileSync(specPath, "utf8"));
const FPS = 30, FADE = 0.22, LEAD = 0.08; // fast cuts: reels lose most viewers in the first 2 seconds

// ---- playwright: local install, else the global one ----
async function loadPlaywright() {
  const tries = [path.resolve(HERE, "../node_modules/playwright-core/index.mjs"), "/home/claude/.npm-global/lib/node_modules/playwright/index.mjs"];
  for (const t of tries) if (fs.existsSync(t)) return import(pathToFileURL(t).href);
  try { return createRequire(import.meta.url)("playwright-core"); } catch { /* */ }
  console.error("Install the browser driver first:  (cd marketing/reels && npm i --no-save playwright-core)");
  process.exit(3);
}
const chromePath = ["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"].find((p) => fs.existsSync(p));

// ---- timing from voice lengths ----
const dur = (f) => Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString().trim());
let t = 0;
const timeline = spec.scenes.map((s, i) => {
  const vo = path.join(voDir, `${i + 1}.wav`);
  const v = fs.existsSync(vo) ? dur(vo) : 0;
  const last = i === spec.scenes.length - 1;
  const len = Math.max(s.min || (s.type === "phone" ? 2.6 : 2.0), v + LEAD + (last ? 0.9 : 0.22));
  const item = { start: t, len, vo: v ? vo : null };
  t += len;
  return item;
});
const TOTAL = Math.round(t * 100) / 100;

// ---- HTML ----
const esc = (s = "") => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]).replace(/\n/g, "<br>");
const fileUrl = (rel) => pathToFileURL(path.join(ASSETS, rel)).href;
const WHATSAPP = spec.whatsapp || "80749 35169";
function sceneHtml(s, i) {
  const bg = s.bg || ({ hook: "red", brand: "red", cta: "red" }[s.type] || "cream");
  const id = `s${i}`;
  switch (s.type) {
    case "hook":
      return `<section class="scene ${bg}" id="${id}">
        ${s.emoji ? `<div class="emoji a-pop" data-in="0">${esc(s.emoji)}</div>` : ""}
        <div class="mix big hookbig a-pop" data-in="0.05">${esc(s.main)}</div>
        ${s.sub ? `<div class="mix mid hl a-fade" data-in="0.45">${esc(s.sub)}</div>` : ""}
        ${s.lines ? `<div class="book a-up" data-in="0.8">${s.lines.map(([n, a]) => `<div class="line">${esc(n)} <b>${esc(a)}</b></div>`).join("")}
          ${s.stamp ? `<div class="stamp a-stamp" data-in="1.7">${esc(s.stamp)}</div>` : ""}</div>` : ""}
      </section>`;
    case "stat":
      return `<section class="scene ${bg}" id="${id}">
        <div class="mix mid a-fade" data-in="0">${esc(s.top)}</div>
        <div class="num" data-count="${Number(s.value) || 0}" data-prefix="${esc(s.prefix ?? "₹")}" data-suffix="${esc(s.suffix || "")}">0</div>
        ${s.bottom ? `<div class="mix mid a-fade" data-in="0.4">${esc(s.bottom)}</div>` : ""}
        ${s.note ? `<div class="mix mid red-t a-fade" data-in="1.9" style="margin-top:30px">${esc(s.note)}</div>` : ""}
      </section>`;
    case "brand":
      return `<section class="scene ${bg}" id="${id}">
        <div class="mix big a-up" data-in="0.05">${esc(s.main)}</div>
        <img class="logo a-pop" data-in="0.6" src="${fileUrl("brand/logo-red.svg")}">
        ${s.sub ? `<div class="mix small a-fade" data-in="1.1" style="margin-top:50px">${esc(s.sub)}</div>` : ""}
      </section>`;
    case "phone":
      return `<section class="scene ${bg} top" id="${id}">
        <div class="phone a-slide" data-in="0"><img src="${fileUrl("screens/" + s.screen)}">${s.screen2 ? `<img class="second" src="${fileUrl("screens/" + s.screen2)}">` : ""}</div>
        <div class="cap a-up" data-in="0.45"><div class="mix capm">${esc(s.main)}</div>${s.sub ? `<div class="mix caps">${esc(s.sub)}</div>` : ""}</div>
      </section>`;
    case "card":
      return `<section class="scene ${bg}" id="${id}">
        ${s.main ? `<div class="mix mid a-fade" data-in="0" style="margin-bottom:50px">${esc(s.main)}</div>` : ""}
        <div class="cardimg a-pop" data-in="0.25"><img src="${fileUrl("screens/" + s.image)}"></div>
        ${s.sub ? `<div class="mix small a-fade" data-in="0.8" style="margin-top:50px">${esc(s.sub)}</div>` : ""}
      </section>`;
    case "list":
      return `<section class="scene ${bg}" id="${id}">
        ${s.main ? `<div class="mix mid a-fade" data-in="0" style="margin-bottom:40px">${esc(s.main)}</div>` : ""}
        <ul class="items">${(s.items || []).map((it, k) => `<li class="a-left" data-in="${(0.35 + k * 0.45).toFixed(2)}">${esc(it)}</li>`).join("")}</ul>
      </section>`;
    case "cta":
    default:
      return `<section class="scene red" id="${id}">
        <img class="logo a-pop" data-in="0.05" src="${fileUrl("brand/logo-red.svg")}" style="height:170px">
        <div class="mix mid a-fade" data-in="0.5" style="margin-top:56px">${esc(s.main || "No payment, no token.")}${s.pill ? `<br><span class="pill">${esc(s.pill)}</span>` : ""}</div>
        <div class="cta a-up" data-in="1.0"><div class="mix ctam">${esc(s.sub || "మీ shop లో FREE demo")}</div><div class="wa">WhatsApp ${esc(WHATSAPP)}</div></div>
      </section>`;
  }
}
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: Figtree; src: url(${fileUrl("fonts/figtree-400.ttf")}); font-weight: 400; }
@font-face { font-family: Figtree; src: url(${fileUrl("fonts/figtree-600.ttf")}); font-weight: 600; }
@font-face { font-family: Figtree; src: url(${fileUrl("fonts/figtree-800.ttf")}); font-weight: 800; }
@font-face { font-family: Telugu; src: url(${fileUrl("fonts/noto-sans-telugu-telugu-600-normal.woff2")}); font-weight: 600; }
@font-face { font-family: Telugu; src: url(${fileUrl("fonts/noto-sans-telugu-telugu-800-normal.woff2")}); font-weight: 800; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 1080px; height: 1920px; overflow: hidden; background: #E8344F; }
body { font-family: Figtree, Telugu, sans-serif; color: #22110C; position: relative; }
.scene { position: absolute; inset: 0; opacity: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 0 80px; }
.scene.top { justify-content: flex-start; padding-top: 100px; }
.red { background: #E8344F; color: #fff; } .cream { background: #FFF8EF; } .dark { background: #22110C; color: #fff; }
.mix { font-family: Figtree, Telugu, sans-serif; font-weight: 800; line-height: 1.3; }
.big { font-size: 104px; } .hookbig { font-size: 128px; line-height: 1.22; } .mid { font-size: 72px; } .small { font-size: 46px; font-weight: 600; }
.hl { color: #FFE08A; margin-top: 18px; } .cream .hl { color: #CC1F3C; } .red-t { color: #CC1F3C; } .red .red-t { color: #FFE08A; }
.emoji { font-size: 150px; margin-bottom: 20px; }
.num { font-family: Figtree; font-weight: 800; font-size: 190px; color: #CC1F3C; line-height: 1; margin: 30px 0 14px; }
.red .num { color: #FFE08A; }
.logo { height: 190px; margin-top: 70px; }
.phone { width: 760px; height: 1368px; border-radius: 64px; border: 18px solid #22110C; background: #22110C; overflow: hidden; box-shadow: 0 40px 90px rgba(0,0,0,.35); position: relative; }
.phone img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: top; }
.phone img.second { opacity: 0; }
.cap { position: absolute; left: 60px; right: 60px; bottom: 120px; border-radius: 36px; padding: 26px 30px; background: #22110C; color: #fff; }
.capm { font-size: 62px; color: #F5B301; } .caps { font-size: 44px; font-weight: 600; margin-top: 4px; }
.cardimg { width: 940px; border-radius: 28px; overflow: hidden; box-shadow: 0 30px 70px rgba(0,0,0,.25); background: #fff; }
.cardimg img { width: 100%; display: block; }
.items { list-style: none; width: 900px; display: grid; gap: 26px; text-align: left; }
.items li { font-family: Figtree, Telugu; font-weight: 800; font-size: 54px; background: #fff; color: #22110C; border-radius: 28px; padding: 26px 34px; box-shadow: 0 14px 30px rgba(0,0,0,.12); }
.cream .items li { border: 3px solid #f0dcc9; }
.book { width: 560px; background: #fff; border-radius: 22px; box-shadow: 0 24px 60px rgba(0,0,0,.25); padding: 36px 44px; text-align: left; color: #22110C; position: relative; margin-top: 60px; }
.book::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 22px; background: #c23a2c; border-radius: 22px 0 0 22px; }
.book .line { font-family: Telugu, Figtree; font-weight: 600; font-size: 40px; border-bottom: 3px dashed #e5d6c8; padding: 10px 0 10px 18px; }
.book .line b { float: right; color: #CC1F3C; font-family: Figtree; }
.stamp { position: absolute; right: -40px; bottom: -30px; font-family: Telugu, Figtree; font-weight: 800; font-size: 60px; color: #CC1F3C; border: 8px solid #CC1F3C; border-radius: 18px; padding: 4px 22px; background: rgba(255,255,255,.92); }
.pill { display: inline-block; background: #F5B301; color: #22110C; border-radius: 28px; padding: 6px 30px; margin-top: 10px; }
.cta { margin-top: 56px; background: #fff; color: #22110C; border-radius: 40px; padding: 34px 40px; width: 900px; }
.ctam { font-size: 54px; color: #CC1F3C; } .wa { margin-top: 14px; font-size: 64px; font-weight: 800; color: #0a7f46; }
</style></head><body>
${spec.scenes.map(sceneHtml).join("\n")}
<script>
const TL = ${JSON.stringify(timeline.map(({ start, len }) => ({ start, len })))};
const F = ${FADE};
const cl = (v) => Math.max(0, Math.min(1, v)), out = (x) => 1 - Math.pow(1 - x, 3);
const back = (x) => { const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
window.render = (t) => {
  TL.forEach(({ start, len }, i) => {
    const el = document.getElementById("s" + i), last = i === TL.length - 1;
    const tin = i === 0 ? 1 : cl((t - start) / F), tout = last ? 1 : 1 - cl((t - start - len) / F);
    const on = t >= start && t < start + len + F;
    el.style.opacity = on ? Math.min(tin, tout) : 0;
    if (!on) return;
    // Scene 1 is fully drawn at frame 0 (no fade-in): the first frame is the hook, never an empty screen.
    const L = (i === 0 ? 0.7 : 0) + t - start;
    // Never a still frame: every scene slowly pushes in; the first one also "punches" on each beat.
    const punch = i === 0 ? 0.025 * Math.max(0, Math.cos((t * Math.PI * 2) / 0.5)) ** 8 : 0;
    el.style.transform = "scale(" + (1 + 0.05 * Math.min(1, (t - start) / len) + punch) + ")";
    el.querySelectorAll("[data-in]").forEach((e) => {
      const p = cl((L - Number(e.dataset.in)) / 0.5);
      const c = e.classList;
      if (c.contains("a-pop")) { e.style.opacity = cl(p * 2); e.style.transform = "scale(" + (0.55 + 0.45 * back(p)) + ")"; }
      else if (c.contains("a-up")) { e.style.opacity = p; e.style.transform = "translateY(" + (1 - out(p)) * 90 + "px)"; }
      else if (c.contains("a-left")) { e.style.opacity = p; e.style.transform = "translateX(" + (1 - out(p)) * -120 + "px)"; }
      else if (c.contains("a-slide")) { const q = out(cl(L / 0.65)); e.style.transform = "translateY(" + (1 - q) * 900 + "px)"; }
      else if (c.contains("a-stamp")) { e.style.opacity = p; e.style.transform = "rotate(-12deg) scale(" + (2.2 - 1.2 * out(p)) + ")"; }
      else { e.style.opacity = p; }
    });
    const second = el.querySelector(".phone .second");
    if (second) second.style.opacity = cl((L - len * 0.5) / 0.4);
    const num = el.querySelector(".num");
    if (num) {
      const v = Number(num.dataset.count) * out(cl((L - 0.3) / 1.4));
      num.textContent = num.dataset.prefix + Math.round(v).toLocaleString("en-IN") + num.dataset.suffix;
    }
  });
};
window.render(0);
</script></body></html>`;

// ---- frames -> video ----
const work = fs.mkdtempSync(path.join(path.dirname(path.resolve(outPath)), ".reel-"));
fs.writeFileSync(path.join(work, "reel.html"), html);
const { chromium } = await loadPlaywright();
const browser = await chromium.launch({ executablePath: chromePath, args: ["--no-sandbox", "--allow-file-access-from-files"] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
await page.goto(pathToFileURL(path.join(work, "reel.html")).href);
await page.evaluate(() => document.fonts.ready);
// Big text never runs off the screen: shrink each headline until no word is cut and it fits 3 lines.
await page.evaluate(() => {
  document.querySelectorAll(".scene").forEach((sc) => { sc.style.opacity = 1; });
  document.querySelectorAll(".big, .hookbig, .mid").forEach((e) => {
    let size = parseFloat(getComputedStyle(e).fontSize);
    const max = 920, lines = e.classList.contains("mid") ? 4 : 3;
    const tooBig = () => e.scrollWidth > max + 2 || e.getBoundingClientRect().width > max + 2 || e.getBoundingClientRect().height > size * 1.3 * lines;
    e.style.maxWidth = max + "px";
    while (tooBig() && size > 48) { size -= 4; e.style.fontSize = size + "px"; }
  });
  document.querySelectorAll(".scene").forEach((sc) => { sc.style.opacity = 0; });
});
await page.waitForTimeout(500);
if (process.env.PREVIEW) { // PREVIEW=1: save one still per scene (middle of each), no video
  for (const [i, s] of timeline.entries()) {
    await page.evaluate((x) => window.render(x), s.start + Math.min(s.len * 0.75, s.len - 0.1));
    await page.screenshot({ path: path.join(path.dirname(path.resolve(outPath)), `preview-${i + 1}.jpg`), type: "jpeg", quality: 70 });
  }
  await browser.close(); fs.rmSync(work, { recursive: true }); console.log("previews written"); process.exit(0);
}
const silent = path.join(work, "video.mp4");
const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-",
  "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p", "-r", String(FPS), silent], { stdio: ["pipe", "inherit", "inherit"] });
const n = Math.round(TOTAL * FPS);
for (let i = 0; i < n; i++) {
  await page.evaluate((x) => window.render(x), i / FPS);
  const buf = await page.screenshot({ type: "jpeg", quality: 92 });
  if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
}
ff.stdin.end();
if ((await new Promise((r) => ff.on("close", r))) !== 0) { console.error("video encode failed"); process.exit(1); }
await browser.close();

// ---- sound: voice on top, a light beat underneath (ducks while the voice speaks), a whoosh on every cut,
// a "ding" where a scene asks for it (sfx: "ding"). All generated here: no music licence needed. -14 LUFS for Instagram.
const clips = timeline.map((s, i) => ({ ...s, i })).filter((s) => s.vo);
const tmpOut = outPath.replace(/\.mp4$/, "") + ".partial.mp4";
const A = (name) => path.join(work, name);
const gen = (file, dur, expr, extra = "") =>
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "lavfi", "-i", `aevalsrc='${expr}':s=44100:d=${dur}`, ...(extra ? ["-af", extra] : []), "-ac", "2", file]);
// 120 bpm: kick on the beat, hat on the off-beat, soft shaker, two-chord pad (Am / F) underneath.
const beat = [
  "0.9*sin(2*PI*(45+90*exp(-25*mod(t,0.5)))*mod(t,0.5))*exp(-7*mod(t,0.5))",
  "0.10*(2*random(0)-1)*exp(-60*mod(t+0.25,0.5))",
  "0.03*(2*random(1)-1)*exp(-90*mod(t,0.125))",
  "0.025*(1-exp(-3*mod(t,2)))*if(lt(mod(t,4),2),sin(2*PI*220*t)+sin(2*PI*261.6*t)+sin(2*PI*329.6*t),sin(2*PI*174.6*t)+sin(2*PI*220*t)+sin(2*PI*261.6*t))",
].join("+");
gen(A("bed.wav"), (TOTAL + 0.5).toFixed(2), beat, `afade=t=out:st=${Math.max(0, TOTAL - 0.8).toFixed(2)}:d=0.8`);
gen(A("whoosh.wav"), "0.35", "(2*random(0)-1)*pow(sin(PI*t/0.35),2)*0.6", "highpass=f=900,lowpass=f=7000");
gen(A("ding.wav"), "0.9", "0.45*sin(2*PI*1318*t)*exp(-5*t)+0.25*sin(2*PI*1976*t)*exp(-7*t)");
const sfx = [];
timeline.forEach((s, i) => { if (i > 0) sfx.push(["whoosh.wav", Math.max(0, s.start - 0.15)]); });
spec.scenes.forEach((s, i) => { if (s.sfx === "ding") sfx.push(["ding.wav", timeline[i].start + 0.35]); });

const args = ["-y", "-loglevel", "error", "-i", silent, "-i", A("bed.wav")];
clips.forEach((c) => args.push("-i", c.vo));
sfx.forEach(([f]) => args.push("-i", A(f)));
const parts = [];
const voIdx = (k) => k + 2, sfxIdx = (k) => clips.length + 2 + k;
clips.forEach((c, k) => { const ms = Math.round((c.start + LEAD) * 1000); parts.push(`[${voIdx(k)}:a]aresample=44100,aformat=channel_layouts=stereo,adelay=${ms}|${ms}[v${k}]`); });
sfx.forEach(([, at], k) => { const ms = Math.round(at * 1000); parts.push(`[${sfxIdx(k)}:a]aresample=44100,aformat=channel_layouts=stereo,volume=0.55,adelay=${ms}|${ms}[s${k}]`); });
parts.push(`[1:a]aresample=44100,aformat=channel_layouts=stereo,volume=0.32[bed]`);
let out;
if (clips.length) {
  parts.push(`${clips.map((_, k) => `[v${k}]`).join("")}amix=inputs=${clips.length}:normalize=0,apad=whole_dur=${TOTAL},asplit=2[vox][key]`);
  parts.push(`[bed][key]sidechaincompress=threshold=0.02:ratio=8:attack=15:release=350[duck]`);
  out = `[vox][duck]${sfx.map((_, k) => `[s${k}]`).join("")}amix=inputs=${2 + sfx.length}:normalize=0`;
} else {
  out = `[bed]${sfx.map((_, k) => `[s${k}]`).join("")}amix=inputs=${1 + sfx.length}:normalize=0`;
}
parts.push(`${out},atrim=0:${TOTAL},loudnorm=I=-14:TP=-1.5:LRA=11[aout]`);
args.push("-filter_complex", parts.join(";"), "-map", "0:v", "-map", "[aout]", "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-t", String(TOTAL));
args.push("-movflags", "+faststart", tmpOut);
execFileSync("ffmpeg", args, { stdio: "inherit" });
fs.renameSync(tmpOut, outPath);
fs.rmSync(work, { recursive: true });
console.log(`done: ${outPath} (${TOTAL}s, ${spec.scenes.length} scenes, ${clips.length} voice clips)`);
