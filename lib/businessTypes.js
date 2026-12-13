// Business types. Each new shop starts with a sample menu for its type (prices are placeholders
// the owner edits). Choice chips come from each item's name (see lib/options.js), so a bakery
// cake gets "Add candle" and a tiffin dosa gets "Extra chutney" automatically.
// Menu rows: [name, category, price, counterOnly?]
export const BUSINESS_TYPES = {
  tea: {
    label: "Tea / coffee stall", icon: "🍵",
    menu: [
      ["Tea", "Tea", 12], ["Ginger tea", "Tea", 15], ["Elaichi tea", "Tea", 15], ["Lemon tea", "Tea", 15],
      ["Filter coffee", "Coffee", 20], ["Black coffee", "Coffee", 15], ["Badam milk", "Beverages", 30],
      ["Boost / Horlicks", "Beverages", 25], ["Rose milk", "Beverages", 30], ["Water bottle", "Beverages", 20],
      ["Osmania biscuit (2)", "Snacks", 10], ["Samosa", "Snacks", 15], ["Cigarettes (ask at counter)", "Cigarettes", 0, true],
    ],
  },
  bakery: {
    label: "Bakery / sweets", icon: "🧁",
    menu: [
      ["Veg puff", "Puffs", 20], ["Egg puff", "Puffs", 25], ["Chicken puff", "Puffs", 35], ["Paneer puff", "Puffs", 30],
      ["Black forest pastry", "Cakes & pastries", 60], ["Pineapple pastry", "Cakes & pastries", 50], ["Chocolate brownie", "Cakes & pastries", 70],
      ["Plum cake (slice)", "Cakes & pastries", 40], ["Osmania biscuit (250 g)", "Biscuits", 80], ["Fruit biscuit (250 g)", "Biscuits", 90],
      ["Bread", "Breads", 45], ["Bun", "Breads", 15], ["Tea", "Drinks", 15], ["Cold coffee", "Drinks", 60],
    ],
  },
  tiffin: {
    label: "Tiffin centre", icon: "🥘",
    menu: [
      ["Idli (2)", "Tiffins", 30], ["Vada (2)", "Tiffins", 40], ["Plain dosa", "Tiffins", 40], ["Masala dosa", "Tiffins", 60],
      ["Onion dosa", "Tiffins", 60], ["Upma", "Tiffins", 35], ["Poori (2)", "Tiffins", 45], ["Pongal", "Tiffins", 45],
      ["Mysore bajji", "Snacks", 30], ["Mirchi bajji", "Snacks", 30], ["Tea", "Drinks", 12], ["Filter coffee", "Drinks", 20],
    ],
  },
  juice: {
    label: "Juice / beverages", icon: "🥤",
    menu: [
      ["Fresh lime soda", "Coolers", 30], ["Lemon juice", "Juices", 25], ["Orange juice", "Juices", 50], ["Watermelon juice", "Juices", 40],
      ["Mango juice", "Juices", 60], ["Sugarcane juice", "Juices", 30], ["Sweet lassi", "Lassi & shakes", 40], ["Buttermilk", "Lassi & shakes", 20],
      ["Banana shake", "Lassi & shakes", 50], ["Chocolate shake", "Lassi & shakes", 70], ["Badam milk", "Lassi & shakes", 40], ["Water bottle", "Others", 20],
    ],
  },
  other: { label: "Other food shop", icon: "🏪", menu: [] },
};
export const TYPE_KEYS = Object.keys(BUSINESS_TYPES);
export const typeLabel = (k) => BUSINESS_TYPES[k]?.label || BUSINESS_TYPES.other.label;
