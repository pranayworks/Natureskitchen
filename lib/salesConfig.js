// Shared labels for the team's sales tools (used by the API checks and the admin screens).
export const PROSPECT_STATUSES = [
  ["to_visit", "To visit"],
  ["visited", "Visited"],
  ["interested", "Interested"],
  ["demo_done", "Demo done"],
  ["won", "Won"],
  ["lost", "Lost"],
];
export const PROSPECT_SOURCES = [
  ["walk_in", "Walk-in visit"],
  ["referral", "Referral"],
  ["website", "Website"],
  ["call", "Phone call"],
  ["marketing", "Marketing campaign"],
  ["other", "Other"],
];
export const CHANNELS = [
  ["flyer", "Flyers"],
  ["poster", "Posters / banners"],
  ["whatsapp", "WhatsApp"],
  ["instagram", "Instagram"],
  ["facebook", "Facebook"],
  ["google", "Google"],
  ["youtube", "YouTube"],
  ["referral", "Referral offer"],
  ["event", "Event / stall"],
  ["visit", "Door-to-door visits"],
  ["other", "Other"],
];
export const keys = (list) => list.map(([k]) => k);
export const labelOf = (list, k) => (list.find(([x]) => x === k) || [k, k])[1];
