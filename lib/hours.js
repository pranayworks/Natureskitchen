// Shop opening hours, in India time. Works on both server and phone.
// hours = { opens_at: "06:00:00" | null, closes_at: "22:30:00" | null, closed_days: [0..6] }

const IST_OFFSET = 5.5 * 60; // minutes
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const toMin = (t) => {
  if (!t || typeof t !== "string") return null;
  const [h, m] = t.split(":").map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : null;
};

// India-time weekday (0 = Sunday) and minute of the day.
export function indiaClock(date = new Date()) {
  const ist = new Date(date.getTime() + IST_OFFSET * 60000);
  return { day: ist.getUTCDay(), min: ist.getUTCHours() * 60 + ist.getUTCMinutes() };
}

export function timeLabel(t) {
  const m = toMin(t);
  if (m == null) return "";
  const h = Math.floor(m / 60), mm = m % 60;
  return `${((h + 11) % 12) + 1}:${String(mm).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

export function isOpenAt(hours, date = new Date()) {
  const closed = hours?.closed_days || [];
  const open = toMin(hours?.opens_at), close = toMin(hours?.closes_at);
  const { day, min } = indiaClock(date);
  if (open == null || close == null || open === close) return !closed.includes(day); // no hours set: open all day
  if (open < close) return !closed.includes(day) && min >= open && min < close;
  // Closes after midnight: the early-morning part belongs to yesterday's opening.
  if (min >= open) return !closed.includes(day);
  if (min < close) return !closed.includes((day + 6) % 7);
  return false;
}

// When the shop opens next, e.g. "today at 6:00 am", "tomorrow at 6:00 am", "Monday at 6:00 am".
export function nextOpening(hours, date = new Date()) {
  const open = toMin(hours?.opens_at);
  const closed = hours?.closed_days || [];
  const { day, min } = indiaClock(date);
  if (closed.length >= 7) return "";
  for (let k = 0; k < 8; k++) {
    const d = (day + k) % 7;
    if (closed.includes(d)) continue;
    if (open == null) return k === 0 ? "today" : k === 1 ? "tomorrow" : DAYS[d];
    if (k === 0 && min >= open) continue;
    const when = k === 0 ? "today" : k === 1 ? "tomorrow" : DAYS[d];
    return `${when} at ${timeLabel(hours.opens_at)}`;
  }
  return "";
}

export function hoursText(hours) {
  const open = toMin(hours?.opens_at), close = toMin(hours?.closes_at);
  const closed = (hours?.closed_days || []).map((d) => DAYS[d].slice(0, 3));
  const time = open == null || close == null || open === close ? "Open all day" : `${timeLabel(hours.opens_at)} – ${timeLabel(hours.closes_at)}`;
  return closed.length ? `${time} · Closed ${closed.join(", ")}` : time;
}

// Same as nextOpening, as parts so each language can say it its own way.
// { k: "today" | "tomorrow" | "day", day: 0-6, time: "6:00 am" | "" } or null if never.
export function nextOpeningParts(hours, date = new Date()) {
  const open = toMin(hours?.opens_at);
  const closed = hours?.closed_days || [];
  const { day, min } = indiaClock(date);
  if (closed.length >= 7) return null;
  for (let k = 0; k < 8; k++) {
    const d = (day + k) % 7;
    if (closed.includes(d)) continue;
    if (open != null && k === 0 && min >= open) continue;
    return { k: k === 0 ? "today" : k === 1 ? "tomorrow" : "day", day: d, time: open == null ? "" : timeLabel(hours.opens_at) };
  }
  return null;
}
