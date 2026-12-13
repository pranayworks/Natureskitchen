// Customisation chips for drinks. Used by the customer page and checked on the server.
export const NOTE_OPTIONS = ["Less sugar", "No sugar", "Strong", "Light", "Extra hot"];

// Categories that get the customisation chips.
const DRINK_WORDS = ["tea", "coffee", "chai", "milk"];

export const hasOptions = (category = "", name = "") => {
  const text = `${category} ${name}`.toLowerCase();
  return DRINK_WORDS.some((w) => text.includes(w));
};

// Keeps only known notes, removes duplicates, and drops pairs that contradict each other.
export function cleanNotes(notes) {
  if (!Array.isArray(notes)) return [];
  const set = new Set(notes.filter((n) => NOTE_OPTIONS.includes(n)));
  if (set.has("No sugar")) set.delete("Less sugar");
  if (set.has("Strong")) set.delete("Light");
  return NOTE_OPTIONS.filter((n) => set.has(n));
}

// One cart line per item + notes combination.
export const lineKey = (itemId, notes = []) => `${itemId}|${cleanNotes(notes).join(",")}`;
