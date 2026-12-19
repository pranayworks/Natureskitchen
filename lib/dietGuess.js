// A first guess of veg / egg / non-veg from a dish name. Only a suggestion: the owner checks it before saving.
const NONVEG = /\b(chicken|chikken|mutton|fish|prawns?|shrimp|keema|kheema|kima|beef|pork|lamb|crab|meat|non[\s-]?veg|seekh|kebab|kabab|haleem|apollo|tangdi|lollipop|natu kodi|kodi|mamsam|chepala|royyalu)\b/i;
const EGG = /\b(egg|eggs|omelette|omelet|omlet|anda|guddu|bhurji)\b/i;
export function guessDiet(name = "") {
  const n = String(name);
  if (/\b(veg|vegetable|paneer)\b/i.test(n) && !/non[\s-]?veg/i.test(n)) return "veg";
  if (NONVEG.test(n)) return "nonveg";
  if (EGG.test(n)) return "egg";
  return "veg";
}
