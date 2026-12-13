// "Your tea in about 3 minutes": estimated from how fast this shop is really
// finishing orders today (the gaps between recent orders being marked ready or handed over).

const DEFAULT_PER_ORDER = 1.5; // minutes, used until the shop has enough orders today
const MIN_PER_ORDER = 0.5;
const MAX_PER_ORDER = 6;

// doneTimes: ISO times when recent orders were finished (ready, or handed over), any order.
export function minutesPerOrder(doneTimes) {
  const t = doneTimes.map((x) => new Date(x).getTime()).filter(Number.isFinite).sort((a, b) => a - b);
  const gaps = [];
  for (let i = 1; i < t.length; i++) {
    const g = (t[i] - t[i - 1]) / 60000;
    if (g > 0 && g <= 15) gaps.push(g); // ignore quiet spells: they're not cooking time
  }
  if (gaps.length < 4) return DEFAULT_PER_ORDER;
  gaps.sort((a, b) => a - b);
  const median = gaps[Math.floor(gaps.length / 2)];
  return Math.min(MAX_PER_ORDER, Math.max(MIN_PER_ORDER, median));
}

// ahead: paid orders before this one still being made. waitedMin: minutes since this order was paid.
export function estimateMinutes({ ahead, perOrder, waitedMin = 0 }) {
  const total = (ahead + 1) * perOrder;
  const left = ahead === 0 ? total - Math.min(waitedMin, total) : total; // the first in line is already being made
  return Math.min(45, Math.max(1, Math.ceil(left)));
}
