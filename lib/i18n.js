"use client";
import { useEffect, useState } from "react";
import { translateMenu } from "@/lib/menuWords";

// Every word a customer sees, in English, Telugu and Hindi.
// Menu item names are translated from a word list (lib/menuWords.js) for display only.
export const LANGS = [
  ["en", "English"],
  ["te", "తెలుగు"],
  ["hi", "हिन्दी"],
];

const T = {
  en: {
    locale: "en-IN",
    language: "Language",
    tagline: "Order, pay, then collect with your token",
    testMode: "Test mode: payment is simulated, no money is charged.",
    paused: "QR ordering is paused right now. Please order at the counter.",
    all: "All",
    closed: "We're closed right now",
    days: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
    when: (p, days) => (p.k === "today" ? "today" : p.k === "tomorrow" ? "tomorrow" : days[p.day]) + (p.time ? ` at ${p.time}` : ""),
    opensAt: (w) => `Opens ${w}. See you then! ☕`,
    hours: "Shop hours",
    search: "Search the menu…",
    clearSearch: "Clear search",
    noMatch: (q) => `Nothing matches "${q}". Try another word.`,
    slot: { morning: "☀️ Good morning! Popular now", afternoon: "🌤️ Good for the afternoon", evening: "🌇 Evening favourites", night: "🌙 Good for tonight" },
    add: "Add",
    popular: "Popular today",
    counter: "Buy at counter",
    viewCart: "View cart",
    items: (n) => `${n} item${n > 1 ? "s" : ""}`,
    yourCart: "Your cart",
    empty: "Your cart is empty.",
    total: "Total",
    pay: (amt) => `Pay ${amt} by UPI`,
    processing: "Processing…",
    addMore: "Add more",
    tokenNote: "Your token number appears as soon as the payment is confirmed.",
    testPay: "Test mode: tapping Pay simulates a successful UPI payment.",
    customise: "How do you like it?",
    qty: "Quantity",
    less: "Less",
    more: "More",
    oneLess: (n) => `One less ${n}`,
    oneMore: (n) => `One more ${n}`,
    close: "Close",
    addToCart: (amt) => `Add to cart · ${amt}`,
    usual: "Your usual",
    orderAgain: "Order again",
    remove: "Remove",
    yourToken: "Your token number",
    showToken: "Show this token number at the counter",
    noToken: "No token yet",
    waitingPay: "Waiting for payment confirmation…",
    progress: "Order progress",
    stepPaid: "Paid",
    stepPreparing: "Preparing",
    stepReady: "Ready",
    stepCollected: "Collected",
    ahead: (n) => (n === 0 ? "You're next!" : `${n} order${n > 1 ? "s" : ""} ahead of you`),
    eta: (m) => `Ready in about ${m} min`,
    etaNote: "Based on how fast the shop is serving right now",
    readyNow: "Your order is ready! Collect it at the counter.",
    collected: "Collected. Thank you, visit again!",
    cancelled: "This order was cancelled.",
    paid: "Paid",
    ref: "Ref",
    orderMore: "Order something else",
    notFound: "Order not found.",
    shopNotFound: "Shop not found. Please scan the QR again.",
    loading: "Loading…",
    phone: "Mobile number (for payment receipt)",
    phoneBad: "Please enter a valid 10-digit mobile number.",
    live: "LIVE",
    liveTime: "Live time",
    rateQ: "How was your order?",
    good: "Good",
    notGood: "Not good",
    thanks: "Thank you for your feedback!",
    whatWrong: "Sorry! What went wrong? (optional)",
    send: "Send",
    reviewAsk: "Glad you liked it! Would you rate us on Google?",
    reviewBtn: "⭐ Rate us on Google",
    share: "Share menu",
    shareLine: "Order & pay on your phone, collect with a token:",
    upsell: (name, price) => `Add ${name} for ${price}?`,
    noMenu: "This shop hasn't added its menu yet. Please order at the counter.",
    err: {
      closed: (w) => `The shop is closed now.${w ? ` It opens ${w}.` : ""}`,
      soldOut: (names) => `Sorry, ${names} just sold out. We've removed it from your cart.`,
      paused: "This shop is not taking QR orders right now. Please order at the counter.",
      notOrderable: "None of these items can be ordered online.",
      notSetUp: "Online payment is not set up yet. Please pay at the counter.",
      phone: "Please enter a valid 10-digit mobile number.",
      tooMany: "Too many unpaid orders from this phone. Please wait a few minutes.",
      invalid: "Something went wrong with your order. Please try again.",
      failed: "Could not place the order. Please try again.",
      payFailed: "Payment failed. Please try again.",
      payIncomplete: "Payment was not completed.",
    },
  },

  te: {
    locale: "te-IN",
    language: "భాష",
    tagline: "ఆర్డర్ చేయండి, పే చేయండి, టోకెన్‌తో తీసుకోండి",
    testMode: "టెస్ట్ మోడ్: నిజమైన డబ్బు కట్ అవ్వదు.",
    paused: "ఇప్పుడు QR ఆర్డర్లు ఆపివేయబడ్డాయి. కౌంటర్ దగ్గర ఆర్డర్ చేయండి.",
    all: "అన్నీ",
    closed: "ఇప్పుడు షాప్ మూసి ఉంది",
    days: ["ఆదివారం", "సోమవారం", "మంగళవారం", "బుధవారం", "గురువారం", "శుక్రవారం", "శనివారం"],
    when: (p, days) => (p.k === "today" ? "ఈరోజు" : p.k === "tomorrow" ? "రేపు" : days[p.day]) + (p.time ? ` ${teTime(p.time)}` : ""),
    opensAt: (w) => `మళ్ళీ ${w}కి తెరుస్తాము. అప్పుడు కలుద్దాం! ☕`,
    hours: "షాప్ సమయాలు",
    search: "మెనూలో వెతకండి…",
    clearSearch: "వెతకడం క్లియర్ చేయండి",
    noMatch: (q) => `"${q}" కి ఏమీ దొరకలేదు. వేరే పదం ప్రయత్నించండి.`,
    slot: { morning: "☀️ శుభోదయం! ఇప్పుడు ఎక్కువగా తీసుకుంటున్నవి", afternoon: "🌤️ మధ్యాహ్నానికి బాగుంటాయి", evening: "🌇 సాయంత్రం ఇష్టమైనవి", night: "🌙 రాత్రికి బాగుంటాయి" },
    add: "జోడించు",
    popular: "ఈరోజు పాపులర్",
    counter: "కౌంటర్ దగ్గర కొనండి",
    viewCart: "కార్ట్ చూడండి",
    items: (n) => `${n} ఐటమ్స్`,
    yourCart: "మీ కార్ట్",
    empty: "మీ కార్ట్ ఖాళీగా ఉంది.",
    total: "మొత్తం",
    pay: (amt) => `${amt} UPI తో పే చేయండి`,
    processing: "ప్రాసెస్ అవుతోంది…",
    addMore: "ఇంకా జోడించండి",
    tokenNote: "పేమెంట్ కన్ఫర్మ్ అవ్వగానే మీ టోకెన్ నంబర్ వస్తుంది.",
    testPay: "టెస్ట్ మోడ్: పే నొక్కితే పేమెంట్ సక్సెస్ అయినట్టు చూపిస్తుంది.",
    customise: "మీకు ఎలా కావాలి?",
    qty: "ఎన్ని",
    less: "తగ్గించు",
    more: "పెంచు",
    oneLess: (n) => `ఒక ${n} తగ్గించు`,
    oneMore: (n) => `ఇంకో ${n} జోడించు`,
    close: "మూసివేయి",
    addToCart: (amt) => `కార్ట్‌లో జోడించు · ${amt}`,
    usual: "మీ రెగ్యులర్ ఆర్డర్",
    orderAgain: "మళ్ళీ ఆర్డర్ చేయండి",
    remove: "తీసివేయి",
    yourToken: "మీ టోకెన్ నంబర్",
    showToken: "ఈ టోకెన్ నంబర్ కౌంటర్ దగ్గర చూపించండి",
    noToken: "ఇంకా టోకెన్ రాలేదు",
    waitingPay: "పేమెంట్ కన్ఫర్మేషన్ కోసం వేచి ఉంది…",
    progress: "ఆర్డర్ స్థితి",
    stepPaid: "పే అయింది",
    stepPreparing: "తయారవుతోంది",
    stepReady: "రెడీ",
    stepCollected: "తీసుకున్నారు",
    ahead: (n) => (n === 0 ? "తరువాత మీదే!" : `మీకంటే ముందు ${n} ఆర్డర్లు ఉన్నాయి`),
    eta: (m) => `సుమారు ${m} నిమిషాల్లో రెడీ`,
    etaNote: "షాప్ ఇప్పుడు ఎంత వేగంగా ఇస్తోందో దాని ఆధారంగా",
    readyNow: "మీ ఆర్డర్ రెడీ! కౌంటర్ దగ్గర తీసుకోండి.",
    collected: "తీసుకున్నారు. ధన్యవాదాలు, మళ్ళీ రండి!",
    cancelled: "ఈ ఆర్డర్ రద్దు చేయబడింది.",
    paid: "పే చేసినది",
    ref: "రిఫరెన్స్",
    orderMore: "ఇంకేమైనా ఆర్డర్ చేయండి",
    notFound: "ఆర్డర్ దొరకలేదు.",
    shopNotFound: "షాప్ దొరకలేదు. దయచేసి QR మళ్ళీ స్కాన్ చేయండి.",
    loading: "లోడ్ అవుతోంది…",
    phone: "మొబైల్ నంబర్ (పేమెంట్ రసీదు కోసం)",
    phoneBad: "సరైన 10 అంకెల మొబైల్ నంబర్ ఇవ్వండి.",
    live: "లైవ్",
    liveTime: "ప్రస్తుత సమయం",
    rateQ: "మీ ఆర్డర్ ఎలా ఉంది?",
    good: "బాగుంది",
    notGood: "బాగాలేదు",
    thanks: "మీ అభిప్రాయానికి ధన్యవాదాలు!",
    whatWrong: "క్షమించండి! ఏం తప్పు జరిగింది? (ఐచ్ఛికం)",
    send: "పంపండి",
    reviewAsk: "మీకు నచ్చినందుకు సంతోషం! గూగుల్‌లో రేటింగ్ ఇస్తారా?",
    reviewBtn: "⭐ గూగుల్‌లో రేట్ చేయండి",
    share: "మెనూ షేర్ చేయండి",
    shareLine: "మీ ఫోన్‌లో ఆర్డర్ చేసి పే చేయండి, టోకెన్‌తో తీసుకోండి:",
    upsell: (name, price) => `${name} ${price}కి జోడించాలా?`,
    noMenu: "ఈ షాప్ ఇంకా మెనూ జోడించలేదు. దయచేసి కౌంటర్ దగ్గర ఆర్డర్ చేయండి.",
    err: {
      closed: (w) => `ఇప్పుడు షాప్ మూసి ఉంది.${w ? ` మళ్ళీ ${w}కి తెరుస్తాము.` : ""}`,
      soldOut: (names) => `క్షమించండి, ${names} ఇప్పుడే అయిపోయింది. మీ కార్ట్ నుండి తీసివేశాము.`,
      paused: "ఈ షాప్ ఇప్పుడు QR ఆర్డర్లు తీసుకోవడం లేదు. కౌంటర్ దగ్గర ఆర్డర్ చేయండి.",
      notOrderable: "ఈ ఐటమ్స్ ఏవీ ఆన్‌లైన్‌లో ఆర్డర్ చేయలేరు.",
      notSetUp: "ఆన్‌లైన్ పేమెంట్ ఇంకా సిద్ధం కాలేదు. కౌంటర్ దగ్గర పే చేయండి.",
      phone: "సరైన 10 అంకెల మొబైల్ నంబర్ ఇవ్వండి.",
      tooMany: "ఈ ఫోన్ నుండి పే చేయని ఆర్డర్లు చాలా ఉన్నాయి. కొన్ని నిమిషాలు ఆగండి.",
      invalid: "మీ ఆర్డర్‌లో ఏదో తప్పు జరిగింది. మళ్ళీ ప్రయత్నించండి.",
      failed: "ఆర్డర్ చేయలేకపోయాము. మళ్ళీ ప్రయత్నించండి.",
      payFailed: "పేమెంట్ విఫలమైంది. మళ్ళీ ప్రయత్నించండి.",
      payIncomplete: "పేమెంట్ పూర్తి కాలేదు.",
    },
  },

  hi: {
    locale: "hi-IN",
    language: "भाषा",
    tagline: "ऑर्डर करें, पेमेंट करें, फिर टोकन से लें",
    testMode: "टेस्ट मोड: पेमेंट सिर्फ़ दिखावटी है, कोई पैसा नहीं कटेगा।",
    paused: "अभी QR ऑर्डर बंद हैं। कृपया काउंटर पर ऑर्डर करें।",
    all: "सभी",
    closed: "अभी दुकान बंद है",
    days: ["रविवार", "सोमवार", "मंगलवार", "बुधवार", "गुरुवार", "शुक्रवार", "शनिवार"],
    when: (p, days) => (p.k === "today" ? "आज" : p.k === "tomorrow" ? "कल" : days[p.day]) + (p.time ? ` ${hiTime(p.time)}` : ""),
    opensAt: (w) => `दुकान ${w} खुलेगी। तब मिलते हैं! ☕`,
    hours: "दुकान का समय",
    search: "मेन्यू में खोजें…",
    clearSearch: "खोज साफ़ करें",
    noMatch: (q) => `"${q}" से कुछ नहीं मिला। कोई और शब्द आज़माएँ।`,
    slot: { morning: "☀️ सुप्रभात! अभी सबसे ज़्यादा लिया जा रहा", afternoon: "🌤️ दोपहर के लिए बढ़िया", evening: "🌇 शाम की पसंद", night: "🌙 रात के लिए बढ़िया" },
    add: "जोड़ें",
    popular: "आज लोकप्रिय",
    counter: "काउंटर पर खरीदें",
    viewCart: "कार्ट देखें",
    items: (n) => `${n} आइटम`,
    yourCart: "आपका कार्ट",
    empty: "आपका कार्ट खाली है।",
    total: "कुल",
    pay: (amt) => `${amt} UPI से पेमेंट करें`,
    processing: "प्रोसेस हो रहा है…",
    addMore: "और जोड़ें",
    tokenNote: "पेमेंट कन्फ़र्म होते ही आपका टोकन नंबर दिखेगा।",
    testPay: "टेस्ट मोड: पेमेंट दबाने पर सफल UPI पेमेंट दिखाया जाएगा।",
    customise: "आपको कैसी चाहिए?",
    qty: "कितने",
    less: "कम करें",
    more: "बढ़ाएँ",
    oneLess: (n) => `एक ${n} कम करें`,
    oneMore: (n) => `एक और ${n} जोड़ें`,
    close: "बंद करें",
    addToCart: (amt) => `कार्ट में जोड़ें · ${amt}`,
    usual: "आपका रोज़ का ऑर्डर",
    orderAgain: "फिर से ऑर्डर करें",
    remove: "हटाएँ",
    yourToken: "आपका टोकन नंबर",
    showToken: "यह टोकन नंबर काउंटर पर दिखाएँ",
    noToken: "अभी टोकन नहीं मिला",
    waitingPay: "पेमेंट कन्फ़र्मेशन का इंतज़ार…",
    progress: "ऑर्डर की स्थिति",
    stepPaid: "पेमेंट हुआ",
    stepPreparing: "बन रहा है",
    stepReady: "तैयार",
    stepCollected: "ले लिया",
    ahead: (n) => (n === 0 ? "अगला नंबर आपका है!" : `आपसे पहले ${n} ऑर्डर हैं`),
    eta: (m) => `लगभग ${m} मिनट में तैयार`,
    etaNote: "दुकान अभी जितनी तेज़ी से दे रही है, उसके हिसाब से",
    readyNow: "आपका ऑर्डर तैयार है! काउंटर से ले लें।",
    collected: "ले लिया। धन्यवाद, फिर आइए!",
    cancelled: "यह ऑर्डर रद्द कर दिया गया।",
    paid: "भुगतान",
    ref: "संदर्भ",
    orderMore: "कुछ और ऑर्डर करें",
    notFound: "ऑर्डर नहीं मिला।",
    shopNotFound: "दुकान नहीं मिली। कृपया QR फिर से स्कैन करें।",
    loading: "लोड हो रहा है…",
    phone: "मोबाइल नंबर (पेमेंट रसीद के लिए)",
    phoneBad: "कृपया सही 10 अंकों का मोबाइल नंबर डालें।",
    live: "लाइव",
    liveTime: "अभी का समय",
    rateQ: "आपका ऑर्डर कैसा था?",
    good: "अच्छा",
    notGood: "अच्छा नहीं",
    thanks: "आपकी राय के लिए धन्यवाद!",
    whatWrong: "माफ़ कीजिए! क्या गलत हुआ? (वैकल्पिक)",
    send: "भेजें",
    reviewAsk: "खुशी है कि आपको पसंद आया! क्या आप गूगल पर रेटिंग देंगे?",
    reviewBtn: "⭐ गूगल पर रेटिंग दें",
    share: "मेन्यू शेयर करें",
    shareLine: "अपने फ़ोन पर ऑर्डर और पेमेंट करें, टोकन से लें:",
    upsell: (name, price) => `${name} ${price} में जोड़ें?`,
    noMenu: "इस दुकान ने अभी मेन्यू नहीं जोड़ा है। कृपया काउंटर पर ऑर्डर करें।",
    err: {
      closed: (w) => `अभी दुकान बंद है।${w ? ` दुकान ${w} खुलेगी।` : ""}`,
      soldOut: (names) => `माफ़ कीजिए, ${names} अभी-अभी खत्म हो गया। हमने इसे आपके कार्ट से हटा दिया है।`,
      paused: "यह दुकान अभी QR ऑर्डर नहीं ले रही। कृपया काउंटर पर ऑर्डर करें।",
      notOrderable: "इनमें से कोई भी आइटम ऑनलाइन ऑर्डर नहीं हो सकता।",
      notSetUp: "ऑनलाइन पेमेंट अभी चालू नहीं है। कृपया काउंटर पर पेमेंट करें।",
      phone: "कृपया सही 10 अंकों का मोबाइल नंबर डालें।",
      tooMany: "इस फ़ोन से बहुत सारे बिना पेमेंट के ऑर्डर हैं। कुछ मिनट रुकें।",
      invalid: "आपके ऑर्डर में कुछ गड़बड़ हुई। फिर से कोशिश करें।",
      failed: "ऑर्डर नहीं हो पाया। फिर से कोशिश करें।",
      payFailed: "पेमेंट नहीं हुआ। फिर से कोशिश करें।",
      payIncomplete: "पेमेंट पूरा नहीं हुआ।",
    },
  },
};

// "6:00 am" → "ఉదయం 6:00" / "सुबह 6:00"
function dayPart(time, words) {
  const m = /^(\d{1,2}):(\d{2}) (am|pm)$/.exec(time || "");
  if (!m) return time;
  const h24 = (Number(m[1]) % 12) + (m[3] === "pm" ? 12 : 0);
  const part = h24 < 5 ? words[3] : h24 < 12 ? words[0] : h24 < 17 ? words[1] : h24 < 20 ? words[2] : words[3];
  return `${part} ${m[1]}:${m[2]}`;
}
function teTime(t) { return dayPart(t, ["ఉదయం", "మధ్యాహ్నం", "సాయంత్రం", "రాత్రి"]); }
function hiTime(t) { return dayPart(t, ["सुबह", "दोपहर", "शाम", "रात"]); }

// Customisation chips: the stored value stays English for the KOT slip.
const NOTE_LABELS = {
  te: {
    "Less sugar": "తక్కువ చక్కెర", "No sugar": "చక్కెర లేకుండా", Strong: "స్ట్రాంగ్", Light: "లైట్", "Extra hot": "బాగా వేడిగా",
    "Less ice": "తక్కువ ఐస్", "No ice": "ఐస్ లేకుండా", "Extra chutney": "ఎక్స్‌ట్రా చట్నీ", "Extra sambar": "ఎక్స్‌ట్రా సాంబార్",
    "Less spicy": "తక్కువ కారం", Parcel: "పార్శిల్", "Add candle": "క్యాండిల్ వేయండి", "Pack as gift": "గిఫ్ట్ ప్యాక్", "Pack separately": "విడిగా ప్యాక్",
  },
  hi: {
    "Less sugar": "कम चीनी", "No sugar": "बिना चीनी", Strong: "कड़क", Light: "हल्की", "Extra hot": "ज़्यादा गरम",
    "Less ice": "कम बर्फ़", "No ice": "बिना बर्फ़", "Extra chutney": "ज़्यादा चटनी", "Extra sambar": "ज़्यादा सांभर",
    "Less spicy": "कम तीखा", Parcel: "पार्सल", "Add candle": "मोमबत्ती लगाएँ", "Pack as gift": "गिफ़्ट पैक", "Pack separately": "अलग पैक",
  },
};

// Translates an error from the server using its code; falls back to the server's English text.
export function errorText(t, json, names = "") {
  const e = t.err;
  switch (json?.code) {
    case "closed": return e.closed(json.next ? t.when(json.next, t.days) : "");
    case "soldOut": return e.soldOut(names);
    case "paused": case "notOrderable": case "notSetUp": case "phone": case "tooMany": case "invalid": return e[json.code];
    default: return json?.error ? (t.locale === "en-IN" ? json.error : e.failed) : e.failed;
  }
}

export function useLang() {
  const [lang, setLang] = useState("en");
  useEffect(() => {
    try {
      const saved = localStorage.getItem("nk_lang");
      if (T[saved]) setLang(saved);
    } catch {}
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const choose = (l) => {
    if (!T[l]) return;
    setLang(l);
    try { localStorage.setItem("nk_lang", l); } catch {}
  };
  const t = T[lang];
  const noteLabel = (n) => NOTE_LABELS[lang]?.[n] || n;
  const tr = (text) => (lang === "en" ? text : translateMenu(text, lang));
  return { lang, setLang: choose, t, noteLabel, tr };
}
