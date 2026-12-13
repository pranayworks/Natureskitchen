// Language tests: every English line exists in Telugu and Hindi, menu words translate,
// and server errors show in the customer's language.
import { test } from "node:test";
import assert from "node:assert/strict";

const { translateMenu } = await import("../../lib/menuWords.js");
const i18n = await import("../../lib/i18n.js");

// The translation table is private to i18n.js, so its text is checked straight from the file.
const src = (await import("node:fs")).readFileSync(new URL("../../lib/i18n.js", import.meta.url), "utf8");
const block = (lang) => src.slice(src.indexOf(`\n  ${lang}: {`), src.indexOf(lang === "hi" ? "\n};" : `\n  ${lang === "en" ? "te" : "hi"}: {`));
const keys = (b) => [...b.matchAll(/^\s{4}(\w+):/gm)].map((m) => m[1]).sort();
const errKeys = (b) => [...b.slice(b.indexOf("err: {")).matchAll(/^\s{6}(\w+):/gm)].map((m) => m[1]).sort();

test("every English line has a Telugu and a Hindi version", () => {
  const en = keys(block("en"));
  assert.ok(en.length > 60, "found the English lines");
  assert.deepEqual(keys(block("te")), en, "Telugu is missing lines");
  assert.deepEqual(keys(block("hi")), en, "Hindi is missing lines");
  assert.deepEqual(errKeys(block("te")), errKeys(block("en")));
  assert.deepEqual(errKeys(block("hi")), errKeys(block("en")));
});

test("Hindi and Telugu text really is in their scripts (no English left behind)", () => {
  for (const [lang, script] of [["te", /[ఀ-౿]/], ["hi", /[ऀ-ॿ]/]]) {
    const b = block(lang);
    const plain = [...b.matchAll(/^\s+\w+: "([^"\n]*)",?$/gm)].map((m) => m[1]); // key: "text",
    const tmpl = [...b.matchAll(/`([^`\n]*)`/g)].map((m) => m[1].replace(/\$\{[^}]*\}/g, "")); // `text ${x}`
    const strings = [...plain, ...tmpl].filter((s) => s.trim().length > 3 && !/^(te|hi)-IN$/.test(s));
    const english = strings.filter((s) => !script.test(s) && /[a-z]{3,}/i.test(s.replace(/UPI|QR|LIVE|Google/g, "")));
    assert.deepEqual(english, [], `${lang} has untranslated lines`);
  }
});

test("menu item names translate word by word, unknown words stay", () => {
  assert.equal(translateMenu("Ginger tea", "hi"), "अदरक चाय");
  assert.equal(translateMenu("Ginger tea", "te"), "అల్లం టీ");
  assert.equal(translateMenu("Osmania biscuit (2)", "hi"), "उस्मानिया बिस्कुट (2)");
  assert.equal(translateMenu("Snacks", "te"), "స్నాక్స్");
  assert.equal(translateMenu("Ravi Special Kulfi", "hi"), "Ravi स्पेशल Kulfi", "unknown words are kept");
  assert.equal(translateMenu("Ginger tea", "en"), "Ginger tea");
});

test("server refusals are shown in the customer's language", () => {
  const tHi = { locale: "hi-IN", days: ["रविवार", "सोमवार"], when: (p, d) => (p.k === "today" ? "आज" : d[p.day]) + (p.time ? ` ${p.time}` : ""),
    err: { closed: (w) => `अभी दुकान बंद है। दुकान ${w} खुलेगी।`, soldOut: (n) => `माफ़ कीजिए, ${n} अभी-अभी खत्म हो गया।`, tooMany: "बहुत", failed: "ऑर्डर नहीं हो पाया।" } };
  assert.equal(i18n.errorText(tHi, { code: "closed", next: { k: "today", day: 1, time: "6:00 am" } }), "अभी दुकान बंद है। दुकान आज 6:00 am खुलेगी।");
  assert.equal(i18n.errorText(tHi, { code: "soldOut" }, "समोसा"), "माफ़ कीजिए, समोसा अभी-अभी खत्म हो गया।");
  assert.equal(i18n.errorText(tHi, { error: "Some English error" }), "ऑर्डर नहीं हो पाया।", "never shows English to a Hindi customer");
  assert.ok(i18n.LANGS.map(([c]) => c).join() === "en,te,hi");
});
