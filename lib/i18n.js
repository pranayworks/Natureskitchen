"use client";
import { useEffect, useState } from "react";

// Customer-facing words in English and Telugu. Menu item names stay as the shop typed them.
const T = {
  en: {
    tagline: "Order, pay, then collect with your token",
    testMode: "Test mode: payment is simulated, no money is charged.",
    paused: "QR ordering is paused right now. Please order at the counter.",
    all: "All",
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
    addToCart: (amt) => `Add to cart · ${amt}`,
    usual: "Your usual",
    orderAgain: "Order again",
    remove: "Remove",
    yourToken: "Your token number",
    showToken: "Show this token number at the counter",
    noToken: "No token yet",
    waitingPay: "Waiting for payment confirmation…",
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
    orderMore: "Order something else",
    notFound: "Order not found.",
    loading: "Loading…",
    phone: "Mobile number (for payment receipt)",
    phoneBad: "Please enter a valid 10-digit mobile number.",
    live: "LIVE",
    rateQ: "How was your order?",
    thanks: "Thank you for your feedback!",
    whatWrong: "Sorry! What went wrong? (optional)",
    send: "Send",
    reviewAsk: "Glad you liked it! Would you rate us on Google?",
    reviewBtn: "⭐ Rate us on Google",
    share: "Share menu",
    upsell: (name, price) => `Add ${name} for ${price}?`,
    noMenu: "This shop hasn't added its menu yet. Please order at the counter.",
  },
  te: {
    tagline: "ఆర్డర్ చేయండి, పే చేయండి, టోకెన్‌తో తీసుకోండి",
    testMode: "టెస్ట్ మోడ్: నిజమైన డబ్బు కట్ అవ్వదు.",
    paused: "ఇప్పుడు QR ఆర్డర్లు ఆపివేయబడ్డాయి. కౌంటర్ దగ్గర ఆర్డర్ చేయండి.",
    all: "అన్నీ",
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
    addToCart: (amt) => `కార్ట్‌లో జోడించు · ${amt}`,
    usual: "మీ రెగ్యులర్ ఆర్డర్",
    orderAgain: "మళ్ళీ ఆర్డర్ చేయండి",
    remove: "తీసివేయి",
    yourToken: "మీ టోకెన్ నంబర్",
    showToken: "ఈ టోకెన్ నంబర్ కౌంటర్ దగ్గర చూపించండి",
    noToken: "ఇంకా టోకెన్ రాలేదు",
    waitingPay: "పేమెంట్ కన్ఫర్మేషన్ కోసం వేచి ఉంది…",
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
    orderMore: "ఇంకేమైనా ఆర్డర్ చేయండి",
    notFound: "ఆర్డర్ దొరకలేదు.",
    loading: "లోడ్ అవుతోంది…",
    phone: "మొబైల్ నంబర్ (పేమెంట్ రసీదు కోసం)",
    phoneBad: "సరైన 10 అంకెల మొబైల్ నంబర్ ఇవ్వండి.",
    live: "లైవ్",
    rateQ: "మీ ఆర్డర్ ఎలా ఉంది?",
    thanks: "మీ అభిప్రాయానికి ధన్యవాదాలు!",
    whatWrong: "క్షమించండి! ఏం తప్పు జరిగింది? (ఐచ్ఛికం)",
    send: "పంపండి",
    reviewAsk: "మీకు నచ్చినందుకు సంతోషం! Googleలో రేటింగ్ ఇస్తారా?",
    reviewBtn: "⭐ Googleలో రేట్ చేయండి",
    share: "మెనూ షేర్ చేయండి",
    upsell: (name, price) => `${name} ${price}కి జోడించాలా?`,
    noMenu: "ఈ షాప్ ఇంకా మెనూ జోడించలేదు. దయచేసి కౌంటర్ దగ్గర ఆర్డర్ చేయండి.",
  },
};

// Telugu labels for the customisation chips (the stored value stays English for the KOT).
export const NOTE_LABELS_TE = {
  "Less sugar": "తక్కువ చక్కెర",
  "No sugar": "చక్కెర లేకుండా",
  Strong: "స్ట్రాంగ్",
  Light: "లైట్",
  "Extra hot": "బాగా వేడిగా",
};

export function useLang() {
  const [lang, setLang] = useState("en");
  useEffect(() => {
    try {
      const saved = localStorage.getItem("nk_lang");
      if (saved === "te" || saved === "en") setLang(saved);
    } catch {}
  }, []);
  const choose = (l) => {
    setLang(l);
    try { localStorage.setItem("nk_lang", l); } catch {}
  };
  const t = T[lang];
  const noteLabel = (n) => (lang === "te" ? NOTE_LABELS_TE[n] || n : n);
  return { lang, setLang: choose, t, noteLabel };
}
