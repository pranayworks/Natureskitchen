"use client";

// Sound + vibration for new orders on the KOT screen.
// Browsers only allow sound after a tap on the page, so unlock() must run from a button tap.
let ctx = null;

export function unlockSound() {
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
    // A silent tick completes the unlock on iPhones.
    const g = ctx.createGain();
    g.gain.value = 0;
    g.connect(ctx.destination);
    const o = ctx.createOscillator();
    o.connect(g);
    o.start();
    o.stop(ctx.currentTime + 0.01);
    return true;
  } catch {
    return false;
  }
}

export const soundReady = () => !!ctx && ctx.state === "running";

// A loud, distinctive three-note "new order" chime, played twice.
export function playChime() {
  try { navigator.vibrate?.([400, 150, 400]); } catch {}
  if (!soundReady()) return false;
  const notes = [880, 1175, 1568];
  const start = ctx.currentTime;
  [0, 0.75].forEach((offset) => {
    notes.forEach((freq, i) => {
      const t = start + offset + i * 0.16;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "square";
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.35, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.16);
    });
  });
  return true;
}

// Keeps the phone/tablet screen on while the KOT is open, so it doesn't sleep and miss orders.
let lock = null;
export async function keepScreenOn() {
  try {
    if ("wakeLock" in navigator && document.visibilityState === "visible") lock = await navigator.wakeLock.request("screen");
    return !!lock;
  } catch {
    return false;
  }
}
export function releaseScreen() {
  try { lock?.release(); } catch {}
  lock = null;
}
