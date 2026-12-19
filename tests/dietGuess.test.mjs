import { test } from "node:test";
import assert from "node:assert/strict";
import { guessDiet } from "../lib/dietGuess.js";
test("guesses veg, egg and non-veg from dish names", () => {
  for (const [n, d] of [["Veg puff", "veg"], ["Egg puff", "egg"], ["Chicken puff", "nonveg"], ["Paneer puff", "veg"], ["Mutton biryani", "nonveg"], ["Chicken 65", "nonveg"], ["Egg fried rice", "egg"], ["Masala chai", "veg"], ["Non veg meals", "nonveg"], ["Veg biryani", "veg"], ["Omelette", "egg"], ["Fish fry", "nonveg"]]) assert.equal(guessDiet(n), d, n);
});
