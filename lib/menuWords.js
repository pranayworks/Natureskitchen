// Common tea-stall and small-shop menu words in Telugu and Hindi, so item names and
// categories show in the customer's language. Words not in this list stay as the shop typed them.
// Only for display: orders, KOT slips and reports always keep the shop's own names.
const W = {
  // drinks
  tea: ["టీ", "चाय"], chai: ["చాయ్", "चाय"], ginger: ["అల్లం", "अदरक"], elaichi: ["యాలకుల", "इलायची"], cardamom: ["యాలకుల", "इलायची"],
  masala: ["మసాలా", "मसाला"], lemon: ["నిమ్మ", "नींबू"], green: ["గ్రీన్", "ग्रीन"], black: ["బ్లాక్", "ब्लैक"], irani: ["ఇరానీ", "ईरानी"],
  coffee: ["కాఫీ", "कॉफ़ी"], filter: ["ఫిల్టర్", "फ़िल्टर"], cold: ["కోల్డ్", "कोल्ड"], hot: ["హాట్", "हॉट"], milk: ["పాలు", "दूध"],
  badam: ["బాదం", "बादाम"], rose: ["రోజ్", "रोज़"], juice: ["జ్యూస్", "जूस"], lassi: ["లస్సీ", "लस्सी"], buttermilk: ["మజ్జిగ", "छाछ"],
  majjiga: ["మజ్జిగ", "छाछ"], water: ["నీళ్ళు", "पानी"], soda: ["సోడా", "सोडा"], lime: ["నిమ్మ", "नींबू"], shake: ["షేక్", "शेक"],
  mango: ["మామిడి", "आम"], orange: ["ఆరెంజ్", "संतरा"], apple: ["ఆపిల్", "सेब"], banana: ["అరటి", "केला"], watermelon: ["పుచ్చకాయ", "तरबूज़"],
  sugarcane: ["చెరుకు", "गन्ना"], boost: ["బూస్ట్", "बूस्ट"], horlicks: ["హార్లిక్స్", "हॉर्लिक्स"], bournvita: ["బోర్న్‌విటా", "बॉर्नविटा"],
  // snacks and food
  samosa: ["సమోసా", "समोसा"], puff: ["పఫ్", "पफ़"], veg: ["వెజ్", "वेज"], egg: ["ఎగ్", "अंडा"], chicken: ["చికెన్", "चिकन"], paneer: ["పనీర్", "पनीर"],
  biscuit: ["బిస్కెట్", "बिस्कुट"], biscuits: ["బిస్కెట్లు", "बिस्कुट"], osmania: ["ఉస్మానియా", "उस्मानिया"], bun: ["బన్", "बन"], bread: ["బ్రెడ్", "ब्रेड"],
  butter: ["బటర్", "मक्खन"], cake: ["కేక్", "केक"], cookie: ["కుకీ", "कुकी"], cookies: ["కుకీలు", "कुकीज़"], rusk: ["రస్క్", "रस्क"],
  sandwich: ["శాండ్‌విచ్", "सैंडविच"], maggi: ["మ్యాగీ", "मैगी"], noodles: ["నూడుల్స్", "नूडल्स"], idli: ["ఇడ్లీ", "इडली"], dosa: ["దోశ", "डोसा"],
  vada: ["వడ", "वड़ा"], upma: ["ఉప్మా", "उपमा"], poori: ["పూరీ", "पूरी"], puri: ["పూరీ", "पूरी"], pongal: ["పొంగల్", "पोंगल"],
  bajji: ["బజ్జీ", "भजिया"], mirchi: ["మిర్చి", "मिर्ची"], pakoda: ["పకోడీ", "पकौड़ा"], pakora: ["పకోడీ", "पकौड़ा"], onion: ["ఉల్లి", "प्याज़"],
  cutlet: ["కట్లెట్", "कटलेट"], chaat: ["చాట్", "चाट"], pani: ["పానీ", "पानी"], meals: ["భోజనం", "भोजन"], rice: ["అన్నం", "चावल"],
  biryani: ["బిర్యానీ", "बिरयानी"], sweet: ["స్వీట్", "मिठाई"], sweets: ["స్వీట్లు", "मिठाइयाँ"], jamun: ["జామూన్", "जामुन"], gulab: ["గులాబ్", "गुलाब"],
  ice: ["ఐస్", "आइस"], pastry: ["పేస్ట్రీ", "पेस्ट्री"], pastries: ["పేస్ట్రీలు", "पेस्ट्री"], brownie: ["బ్రౌనీ", "ब्राउनी"], plum: ["ప్లమ్", "प्लम"],
  slice: ["స్లైస్", "स्लाइस"], forest: ["ఫారెస్ట్", "फ़ॉरेस्ट"], pineapple: ["పైనాపిల్", "अनानास"], fruit: ["ఫ్రూట్", "फ़्रूट"], puffs: ["పఫ్స్", "पफ़"],
  cakes: ["కేకులు", "केक"], breads: ["బ్రెడ్స్", "ब्रेड"], fresh: ["ఫ్రెష్", "ताज़ा"], coolers: ["కూలర్స్", "ठंडे पेय"], shakes: ["షేక్స్", "शेक"],
  tiffins: ["టిఫిన్లు", "नाश्ता"], plain: ["ప్లెయిన్", "सादा"], mysore: ["మైసూర్", "मैसूर"], uttapam: ["ఊతప్పం", "उत्तपम"], cream: ["క్రీమ్", "क्रीम"], chocolate: ["చాక్లెట్", "चॉकलेट"], peanut: ["పల్లీ", "मूंगफली"], chips: ["చిప్స్", "चिप्स"],
  // categories and other words
  snacks: ["స్నాక్స్", "नाश्ता"], snack: ["స్నాక్", "नाश्ता"], beverages: ["పానీయాలు", "पेय"], drinks: ["డ్రింక్స్", "पेय"],
  breakfast: ["టిఫిన్", "नाश्ता"], tiffin: ["టిఫిన్", "टिफ़िन"], bakery: ["బేకరీ", "बेकरी"], other: ["ఇతరాలు", "अन्य"], others: ["ఇతరాలు", "अन्य"],
  cigarettes: ["సిగరెట్లు", "सिगरेट"], cigarette: ["సిగరెట్", "सिगरेट"], special: ["స్పెషల్", "स्पेशल"], small: ["చిన్న", "छोटा"],
  large: ["పెద్ద", "बड़ा"], big: ["పెద్ద", "बड़ा"], half: ["హాఫ్", "हाफ़"], full: ["ఫుల్", "फ़ुल"], cup: ["కప్", "कप"], glass: ["గ్లాస్", "गिलास"],
  plate: ["ప్లేట్", "प्लेट"], pack: ["ప్యాక్", "पैक"], and: ["మరియు", "और"], with: ["తో", "के साथ"], without: ["లేకుండా", "बिना"], sugar: ["చక్కెర", "चीनी"],
};
const COL = { te: 0, hi: 1 };

// "Osmania biscuit (2)" → "ఉస్మానియా బిస్కెట్ (2)". Unknown words are kept as they are.
export function translateMenu(text, lang) {
  if (!text || !(lang in COL)) return text;
  const col = COL[lang];
  return String(text).replace(/[A-Za-z]+/g, (word) => {
    const hit = W[word.toLowerCase()];
    return hit ? hit[col] : word;
  });
}
