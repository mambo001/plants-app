// One-time script for the plant sheet. Add it next to main.gs under Extensions >
// Apps Script, and delete it once the tidy tab is in use.
//
// 1. Run makeTidyTab. It copies the Plants tab into "Plants tidy", with one row
//    per crop, dropdowns and checks. The Plants tab itself does not change.
// 2. Go through the yellow cells. Each has a note that says what to decide.
// 3. Run useTidyTab. The app reads the tidy tab from its next update on.

const YELLOW = "#fff2cc"; // needs a decision
const PINK = "#f4cccc"; // still empty

/** Vegetables for the lowlands, by the Agricultural Training Institute (Tagalog). */
const GUIDE =
  "https://ati2.da.gov.ph/ati-4b/content/sites/default/files/2022-12/lowland_vegetables.pdf";

const MONTH = "(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)";
const MONTHS = `${MONTH}([-–]${MONTH})?`;

/**
 * The columns of the tidy tab. Each has the help people see on its header, and
 * mostly a rule for its cells. The rules match scripts/check-plants.ts.
 */
const COLUMNS = {
  title: {
    help: "English name / Filipino name, like Tomato / Kamatis. One row per crop.",
    width: 220,
    rule: (cell) =>
      formulaRule_(
        `=COUNTIF($A$2:$A, ${cell})=1`,
        "This crop already has a row.",
      ),
  },
  season: {
    help: "When it is planted. It should fit the planting months.",
    rule: () =>
      listRule_(["Cool Season", "Dry Season", "Wet Season", "Year-Round"]),
  },
  lifecycle: {
    help: "Annual: planted again every year. Biennial: lives for two years. Perennial: keeps growing.",
    rule: () => listRule_(["Annual", "Biennial", "Perennial"]),
  },
  sun: {
    help: "How much sun it needs.",
    rule: () =>
      listRule_(["Full Sun", "Full Sun to Partial Shade", "Partial Shade"]),
  },
  water: {
    help: "How much water it needs.",
    rule: () => listRule_(["Low", "Low to Moderate", "Moderate", "High"]),
  },
  soil: {
    help: "Pick one, or type your own.",
    rule: () => listRule_(SOILS, { orOther: true }),
  },
  spacing: { help: "Space between plants, like 20–30 cm." },
  planting: {
    help: "Months to plant, like Nov-Feb. Two seasons: Oct-Feb, May-Sep. All year: Any month.",
    rule: (cell) =>
      textRule_(
        cell,
        `Any month|${MONTHS}(, ${MONTHS})*`,
        "Use months like Nov-Feb, or Oct-Feb, May-Sep, or Any month.",
      ),
  },
  edibleParts: { help: "The parts people eat, like Leaves, Stems." },
  notes: { help: "A tip or a fact. The app shows it.", width: 300 },
  fertilizerNeeds: {
    help: "How much and how often, like Moderate; compost every 3 weeks.",
    width: 200,
  },
  companionPlants: {
    help: "Plants that grow well next to it, with commas in between.",
  },
  potSize: { help: "The smallest pot that works, like 30–40 cm pot." },
  difficulty: {
    help: "How hard it is for a beginner.",
    rule: () => listRule_(["Easy", "Moderate", "Hard"]),
  },
  daysToHarvest: {
    help: "Days from planting to harvest, like 55-65.",
    rule: (cell) =>
      textRule_(
        cell,
        "\\d+([-–]\\d+)?\\+?( \\(.+\\))?",
        "Use days like 60 or 55-65.",
      ),
  },
  otherNames: {
    help: "Optional. Other names people may search for, with commas in between. Keep the old names, because links to the plant may still use them.",
    width: 300,
  },
  source: {
    help: "Optional. Where the facts come from. Paste a link.",
    width: 200,
  },
  checked: {
    help: "Tick it once someone has compared the row with its source.",
    width: 80,
    rule: () => SpreadsheetApp.newDataValidation().requireCheckbox().build(),
  },
};

const SOILS = [
  "Rich Organic Soil",
  "Fertile Loamy Soil",
  "Loamy Soil",
  "Well-Draining Soil",
  "Well-Draining Loamy Soil",
  "Rich Loamy Soil",
  "Sandy Loam",
  "Moist Soil",
  "Well-Draining Organic Soil",
  "Deep Loose Loam",
  "Moist Well-Draining Soil",
  "Sandy Soil",
  "Rich Moist Soil",
];

/**
 * Old rows that become one crop, and rows with a clearer title. A crop starts as
 * a copy of the first row in `from`, then gets the values in `set`. `ask` turns a
 * cell yellow with that note, and `names` adds names people may search for.
 */
const CROPS = [
  {
    title: "Bok Choy / Pechay",
    from: [
      "Pak Choi (Bok Choy / Pai-Tsai)",
      "Pechay (Chinese Cabbage)",
      "Taiwanese Pai-Tsai (Pak Choy variant)",
      "Bok Choy / Chinese Cabbage",
    ],
    set: {
      notes:
        "Fast-growing leafy vegetable, common in the Philippines. Seeds: Ramgo, Known-You.",
    },
    ask: {
      title:
        'The old row "Pechay (Chinese Cabbage)" had the numbers of pechay Baguio, which has its own row. These come from the other three rows.',
    },
  },
  {
    title: "Mint / Yerba Buena",
    from: ["Mint", "Mint / Peppermint", "Spearmint / Green Mint"],
    set: {
      soil: "Moist Well-Draining Soil",
      spacing: "20–30 cm",
      notes:
        "Spreads fast, so keep it in a pot. Types: peppermint, and spearmint, which is milder. Seeds: Ramgo.",
    },
  },
  {
    title: "Okra",
    from: [
      "Okra (Smooth Green)",
      "Okra (Red / Ladyfinger)",
      "Okra (Green / Ladyfinger)",
    ],
    set: {
      season: "Year-Round",
      source: GUIDE,
      notes:
        "Types: smooth green, and red, which is also ornamental. Seeds: Ramgo.",
    },
    ask: {
      planting:
        "The official guide says okra grows all year with enough water.",
    },
  },
  {
    title: "French Bean / Baguio Beans",
    from: [
      "French Bean / Green Bean",
      "Baguio Beans (Pole / Snap)",
      "French Bean (Climbing / Pole)",
    ],
    set: {
      daysToHarvest: "45–75",
      spacing: "25–40 cm",
      potSize: "30–40 cm pot, with a trellis for climbing types",
      notes:
        "Bush types stand on their own. Climbing (pole) types need a trellis. Seeds: Ramgo.",
    },
    names: ["Abitsuwelas"],
  },
  {
    title: "Sunflower",
    from: ["Sunflower", "Sunflower (Giant Hybrid)"],
    set: {
      spacing: "30–60 cm",
      notes: "Giant hybrids need the wider spacing. Seeds: Ramgo.",
    },
  },
  {
    title: "Napa Cabbage / Pechay Baguio",
    from: ["Napa Cabbage (Pechay Baguio)", "Cabbage (Chinese / Napa)"],
    set: {
      sun: "Full Sun to Partial Shade",
      spacing: "30–60 cm",
      edibleParts: "Leaves",
      notes:
        "Chinese cabbage that forms a head. Popular in stir-fries and kimchi.",
    },
  },
  {
    title: "Bitter Gourd / Ampalaya",
    from: ["Amplaya (Bitter Gourd / Balsam Pear)", "Bitter Melon / Ampalaya"],
    set: {
      edibleParts: "Fruit, Leaves",
      notes:
        "Climbing vine, common in Filipino cooking. Grow it on a trellis. Seeds: Known-You.",
    },
  },
  {
    title: "Cucumber / Pipino",
    from: [
      "Cucumber (Slicing / Persian)",
      "Cucumber (Slicing / Green Long)",
      "Cucumber (Pickling / Short)",
    ],
    set: {
      soil: "Well-Draining Loamy Soil",
      spacing: "40–90 cm (trellis)",
      notes:
        "Types: long ones for salads, and short ones for pickles, which can grow closer together (40–60 cm). Seeds: Known-You.",
    },
  },
  {
    title: "Melon / Milon",
    from: [
      "Melon (Honeydew / Cantaloupe)",
      "Musk Melon (Netted Melon)",
      "Cantaloupe (Sweet Melon)",
    ],
    set: {
      soil: "Well-Draining Organic Soil",
      notes:
        "Types: honeydew, cantaloupe and other netted melons. Seeds: Known-You.",
    },
  },
  {
    title: "Watermelon / Pakwan",
    from: ["Watermelon", "Watermelon (Red Flesh)"],
    set: {
      soil: "Sandy Loam",
      notes:
        "Seeded and seedless hybrids, many with red flesh. Seeds: Known-You.",
    },
  },
  {
    title: "Sweet Corn / Mais",
    from: ["Sweet Corn", "Sweet Corn (Yellow)", "Sweet Corn (White / Baby)"],
    set: {
      water: "Moderate",
      soil: "Fertile Loamy Soil",
      edibleParts: "Kernels",
      notes:
        "Types: yellow sweet corn, and white baby corn, which grows fast. Seeds: Ramgo, Known-You.",
    },
  },
  {
    title: "Chinese Kale / Kai-lan",
    from: ["Chinese Kale (Kai-lan)", "Chinese Kale / Gai Lan"],
    set: {
      notes: "Leafy green, popular in Asian cooking. Seeds: Known-You.",
    },
  },
  {
    title: "Carrot / Karot",
    from: [
      "Carrot (Improved Kuroda)",
      "Carrot (Imperator / Long)",
      "Carrot (Nantes / Medium)",
    ],
    set: {
      lifecycle: "Annual",
      soil: "Deep Loose Loam",
      potSize: "25–40 cm deep pot",
      edibleParts: "Roots",
      notes:
        "Types: Improved Kuroda, Nantes (medium) and Imperator (long). Seeds: Ramgo, Known-You.",
    },
  },
  {
    title: "Chives / Kutsay",
    from: ["Chives", "Chives / Allium Schoenoprasum"],
    set: {
      sun: "Full Sun to Partial Shade",
      spacing: "15–20 cm",
      potSize: "20–25 cm pot",
      notes: "Hardy perennial herb for garnishes. Seeds: Ramgo.",
    },
    ask: {
      title:
        "Kutsay is garlic chives (Allium tuberosum). An old row said Allium schoenoprasum, the common chive. Which one is this?",
    },
  },
  {
    title: "Mustard Greens / Mustasa",
    from: [
      "Mustard (Leaf Mustard / Brassica juncea)",
      "Mustard Greens (Local / Talbos Mustasa)",
    ],
    set: {
      notes: "Fast-growing leafy vegetable, popular in the Philippines.",
    },
  },
  {
    title: "Radish (Small Red)",
    from: ["Radish", "Radish (Round / Red)"],
    set: {
      potSize: "20–25 cm pot",
      edibleParts: "Roots, Leaves",
      notes: "Fast-growing root vegetable. Seeds: Ramgo.",
    },
  },
  {
    title: "Beetroot / Remolatsa",
    from: ["Beetroot", "Beetroot (Red / Local)"],
    set: {
      lifecycle: "Annual",
      sun: "Full Sun to Partial Shade",
      soil: "Rich Loamy Soil",
      edibleParts: "Roots, Leaves",
      notes: "The leaves are nutritious too. Seeds: Known-You.",
    },
  },
  {
    title: "Sweet Potato / Kamote",
    from: ["Sweet Potato", "Sweet Potato / Kamote"],
    set: {
      lifecycle: "Perennial",
      soil: "Sandy Loam",
      edibleParts: "Roots, Leaves",
      notes:
        "Common root crop with a high yield in sandy soil. The leaves (talbos ng kamote) are eaten too.",
    },
    names: ["Talbos ng Kamote"],
  },
  {
    title: "Cassava / Kamoteng Kahoy",
    from: ["Cassava"],
  },
  {
    title: "Moringa / Malunggay",
    from: ["Moringa (Drumstick Tree)"],
    set: {
      soil: "Well-Draining Soil",
    },
  },
  {
    title: "Bell Pepper (Sweet Pepper)",
    from: [
      "Bell Pepper (Sweet Pepper)",
      "Chili (Sweet / Bell Pepper Hybrid)",
      "Sweet Pepper (Mini / Cherry Type)",
    ],
    set: {
      daysToHarvest: "65–90",
      spacing: "30–50 cm",
      potSize: "25–40 cm pot",
      notes:
        "Mini (cherry) types are ready sooner, in 65–85 days. Seeds: Ramgo (California Wonder), Known-You.",
    },
  },
  {
    title: "Hot Pepper / Sili",
    from: ["Hot Pepper / Chili", "Chili / Cayenne"],
    set: {
      source: GUIDE,
      spacing: "25–45 cm",
      notes: "Cayenne is a common type. Seeds: Ramgo, Known-You.",
    },
  },
  {
    title: "Eggplant / Talong",
    from: [
      "Eggplant (Asian / Long)",
      "Eggplant (Round / Local)",
      "Eggplant (Long / Asian)",
    ],
    set: {
      season: "Year-Round",
      planting: "Oct–Feb, May–Sep",
      source: GUIDE,
      soil: "Loamy Soil",
      spacing: "50–60 cm",
      notes: "Types: long, and local round ones. Seeds: Ramgo, Known-You.",
    },
    ask: {
      planting:
        "The official guide says Oct–Feb in the dry season and May–Sep in the rainy season.",
    },
  },
  {
    title: "Amaranth / Kulitis",
    from: [
      "Amaranth (Leaf Amaranth)",
      "Amaranth / Red Spinach",
      "Amaranth / Green Spinach",
    ],
    set: {
      soil: "Fertile Loamy Soil",
      edibleParts: "Leaves, Stems, Seeds",
      notes:
        "Fast-growing leafy vegetable, common in the Philippines. Types: green and red. Seeds: Known-You.",
    },
  },
  {
    title: "Bunching Onion / Sibuyas Dahon",
    from: ["Leek / Bunching Onion"],
    set: {
      lifecycle: "Perennial",
    },
    ask: {
      title:
        'The old title was "Leek / Bunching Onion". Its note is about sibuyas dahon, and leek has its own row.',
    },
  },
  {
    title: "Microgreens Pea Tendril (Pea Shoots)",
    from: ["Microgreens Pea Tendril (Pea Shoots)"],
    set: {
      lifecycle: "Annual",
    },
  },
  {
    title: "Squash / Kalabasa",
    from: [
      "Pumpkin (Winter Squash)",
      "Taiwanese Pumpkin / Winter Squash",
      "Pumpkin (Large / Local)",
      "Squash (Butternut / Winter)",
    ],
    set: {
      planting: "Oct–Dec, May–Jul",
      source: GUIDE,
      spacing: "80–150 cm",
      potSize: "Large bed or ground",
      edibleParts: "Fruit, Leaves, Seeds",
      notes:
        "Plant in Oct–Dec in the lowlands, and in May–Jul in the highlands. Types: local pumpkin for stews, and butternut. Seeds: Known-You.",
    },
    ask: {
      planting:
        "The official guide says Oct–Dec in the lowlands and May–Jul in the highlands. Does the season still fit?",
    },
  },
  {
    title: "Zucchini (Summer Squash)",
    from: ["Zucchini (Summer Squash)", "Zucchini / Summer Squash"],
    set: {
      edibleParts: "Fruit, Flowers",
      notes: "Compact summer squash. Seeds: Ramgo.",
    },
  },
  {
    title: "Bird's Eye Chili / Siling Labuyo",
    from: [
      "Chili (Bird’s Eye / Small Hot Pepper)",
      "Chili (Bird’s Eye / Small Hot)",
    ],
    set: {
      source: GUIDE,
      notes: "Small and very popular hot pepper. Seeds: Known-You.",
    },
  },
  {
    title: "Daikon Radish / Labanos",
    from: ["Taiwanese Radish / Daikon", "Radish (Daikon / Long White)"],
    set: {
      soil: "Deep Loose Loam",
      potSize: "25–40 cm deep pot",
      edibleParts: "Roots, Leaves",
      notes: "Long white radish. Seeds: Known-You.",
    },
  },
  {
    title: "Cabbage / Repolyo",
    from: [
      "Cabbage (Green Head)",
      "Cabbage (Green / Local)",
      "Cabbage (Red / Purple)",
    ],
    set: {
      soil: "Fertile Loamy Soil",
      spacing: "40–60 cm",
      edibleParts: "Leaves",
      notes:
        "Types: green, for stir-fries and soups, and red or purple. Seeds: Known-You.",
    },
  },
  {
    title: "Broccoli",
    from: ["Broccoli", "Broccoli (Calabrese / Green)"],
    set: {
      notes: "Grows compact heads. Seeds: Known-You.",
    },
  },
  {
    title: "Cauliflower / Koliplor",
    from: ["Cauliflower", "Cauliflower (White / Local)"],
    set: {
      edibleParts: "Curds, Leaves",
      notes: "Seeds: Known-You.",
    },
  },
  {
    title: "Winged Bean / Sigarilyas",
    from: ["Winged Bean (Asparagus Bean)"],
    set: {
      lifecycle: "Perennial",
    },
    ask: {
      title:
        'The old title also said "Asparagus Bean". That usually means sitaw, a different crop.',
    },
  },
  {
    title: "Bottle Gourd / Upo",
    from: ["Pearl Gourd / Bottle Gourd (Lagenaria)", "Bottle Gourd / Upo"],
    set: {
      spacing: "60–150 cm",
      potSize: "Large bed or 45+ cm container, with a trellis",
      edibleParts: "Fruit, Leaves",
      notes: "Popular climbing gourd. Grow it on a trellis. Seeds: Known-You.",
    },
  },
  {
    title: "Mango / Mangga",
    from: ["Mango (Tree)"],
    set: {
      season: "Dry Season",
      lifecycle: "Perennial",
    },
    ask: {
      season:
        'Was "Fruit Season Varies", which is about harvesting. This column is about planting.',
    },
  },
  {
    title: "Tomato / Kamatis",
    from: [
      "Tomato (Hybrid / Fresh Market)",
      "Tomato (Beefsteak / Large Fruit)",
      "Tomato (Roma / Paste)",
    ],
    set: {
      season: "Year-Round",
      planting: "Any month",
      source: GUIDE,
      daysToHarvest: "70–100",
      soil: "Rich Loamy Soil",
      spacing: "40–60 cm",
      potSize: "35–45 cm pot",
      notes:
        "Does best in cool, dry places. Types: fresh market, beefsteak for slicing (80–100 days), and Roma for sauces (75–90 days). Seeds: Known-You.",
    },
    ask: {
      planting:
        "The official guide says tomatoes for eating fresh can be planted all year, and those for processing only in the dry season.",
    },
  },
  {
    title: "Cherry Tomato",
    from: ["Tomato (Mini / Cherry)", "Tomato (Cherry / Red)"],
    set: {
      season: "Year-Round",
      planting: "Any month",
      source: GUIDE,
      spacing: "30–50 cm",
      potSize: "30–40 cm pot",
      notes: "Small, sweet tomatoes. Seeds: Ramgo, Known-You.",
    },
    ask: {
      planting:
        "The official guide says tomatoes for eating fresh can be planted all year.",
    },
  },
  {
    title: "Chrysanthemum (Edible / Garland Chrysanthemum)",
    from: ["Chrysanthemum (Edible / Garland Chrysanthemum)"],
    set: {
      lifecycle: "Annual",
      sun: "Full Sun to Partial Shade",
    },
  },
  {
    title: "Spinach",
    from: [
      "Spinach (Local / Talbos ng Kamote Type)",
      "Spinach (Baby / Petite)",
    ],
    set: {
      spacing: "10–25 cm",
      potSize: "20–30 cm pot",
      notes: "Fast-growing. Baby types have tender leaves.",
    },
    ask: {
      title:
        'The old title also said "Talbos ng Kamote". Those are sweet potato leaves, so that name moved to Sweet Potato / Kamote.',
    },
  },
  {
    title: "Lettuce / Litsugas",
    from: ["Lettuce (Romaine / Cos)", "Lettuce (Butterhead / Boston)"],
    set: {
      notes:
        "Types: butterhead, and romaine for salads and sandwiches. Seeds: Known-You.",
    },
  },
  {
    title: "Celery / Kintsay",
    from: ["Celery", "Celery (Local / Green)"],
    set: {
      lifecycle: "Annual",
      notes: "Seeds: Ramgo, Known-You.",
    },
  },
  {
    title: "Leek",
    from: [
      "Leek",
      "Leek (Baby / Small)",
      "Leek (Giant / Commercial Type)",
      "Leek (Baby / Thin Type)",
      "Leek (Sandwich / Small Bunch)",
    ],
    set: {
      spacing: "10–25 cm",
      notes:
        "Baby types can grow close together (10–15 cm). Giant types need 20–25 cm and 100–140 days.",
    },
  },
  {
    title: "Kale",
    from: ["Kale (Curly)", "Kale (Lacinato / Dinosaur)"],
    set: {
      spacing: "30–45 cm",
      notes:
        "Very nutritious. Types: curly, and lacinato (dinosaur). Seeds: Known-You.",
    },
  },
  {
    title: "Parsley",
    from: ["Parsley (Flat / Italian)", "Parsley (Curly)"],
    set: {
      notes: "Herb for garnishes and cooking. Types: flat (Italian) and curly.",
    },
  },
  {
    title: "Basil / Balanoy",
    from: [
      "Basil (Sweet / Genovese)",
      "Basil (Thai / Lemon)",
      "Basil / Sweet",
      "Basil / Thai",
    ],
    set: {
      notes:
        "Types: sweet (Genovese) for pesto, and Thai or lemon for Asian dishes. Seeds: Ramgo, Known-You.",
    },
  },
  {
    title: "Cilantro / Wansoy",
    from: ["Coriander / Cilantro"],
  },
  {
    title: "Oregano",
    from: ["Oregano", "Oregano / Greek", "Oregano / Italian"],
    set: {
      water: "Low to Moderate",
      soil: "Well-Draining Loamy Soil",
      potSize: "20–30 cm pot",
      notes:
        "Mediterranean herb for pasta and pizza. The Italian type is stronger than the Greek. Seeds: Ramgo, Known-You.",
    },
  },
  {
    title: "Water Spinach / Kangkong",
    from: ["Kangkong / Water Spinach"],
    set: {
      soil: "Moist Soil",
    },
  },
  {
    title: "Garlic / Bawang",
    from: ["Garlic (Local / Native)", "Garlic (Purple / Imported)"],
    set: {
      daysToHarvest: "90–100",
      notes:
        "Types: native, which is easy to grow in pots, and imported purple, which has a stronger flavor.",
    },
  },
  {
    title: "Onion / Sibuyas",
    from: ["Onion (Red / Local)", "Onion (White / Imported)"],
    set: {
      notes:
        "Grow from seeds or sets. Types: local red, and imported white, which yields more.",
    },
  },
  {
    title: "Shallot / Sibuyas Tagalog",
    from: ["Shallot / Bawang Lingo", "Shallot (Imported / Long)"],
    set: {
      notes: "Grow from seeds or sets. Imported long types yield more.",
    },
    ask: {
      title:
        'The old title said "Bawang Lingo". That name did not turn up anywhere, so it is left out. Do you know it?',
    },
  },
  {
    title: "Endive / Escarole",
    from: ["Endive / Escarole", "Escarole (Curly / Frisée)"],
    set: {
      notes: "Slightly bitter salad green. The curly type is called frisée.",
    },
  },
  {
    title: "Pea / Sitsaro",
    from: [
      "Green Pea / Garden Pea",
      "Sugar Snap Pea",
      "Snow Pea / Chinese Pea",
    ],
    set: {
      notes:
        "Cool-season legume. Grow it on a trellis. Types: garden pea, snow pea (thin pods) and sugar snap (sweet, crunchy pods).",
    },
  },
  {
    title: "Peanut / Mani",
    from: ["Peanut / Groundnut"],
  },
  {
    title: "Soybean / Utaw",
    from: ["Soybean / Soya Bean"],
  },
  {
    title: "Luffa / Patola",
    from: ["Luffa / Sponge Gourd"],
    set: {
      season: "Year-Round",
      planting: "Any month",
      source: GUIDE,
      notes:
        "Climbing vine. Eat the young fruit. Best planted in Jun–Sep, or in Feb–May with enough water.",
    },
    ask: {
      planting:
        "The official guide says any month, and best in Jun–Sep, or in Feb–May with enough water.",
    },
  },
  {
    title: "Taro / Gabi",
    from: ["Taro / Gabi"],
    set: {
      soil: "Moist Soil",
    },
  },
  {
    title: "Lemongrass / Tanglad",
    from: ["Lemongrass / Tanglad", "Lemongrass (Thai / Aromatic)"],
    set: {
      notes: "The fragrant leaves are used in tea and soups.",
    },
  },
];

/** Builds the "Plants tidy" tab. Run this first. */
function makeTidyTab() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const plants = ss.getSheetByName("Plants");
  const [headers, ...values] = plants.getDataRange().getValues();
  const old = values
    .map((row) =>
      Object.fromEntries(
        headers.map((name, i) => [name, String(row[i]).trim()]),
      ),
    )
    .filter((row) => Object.values(row).some(Boolean));

  const titles = old.map((row) => row.title);
  const missing = CROPS.flatMap((crop) => crop.from).filter(
    (title) => !titles.includes(title),
  );
  if (missing.length > 0) {
    throw new Error(
      `Nothing was changed. The Plants tab no longer has: ${missing.join("; ")}`,
    );
  }

  const done = new Set();
  const rows = old.flatMap((row) => {
    const crop = CROPS.find(({ from }) => from.includes(row.title));
    if (!crop)
      return mergeRows_({ title: row.title, from: [row.title] }, [row]);
    if (done.has(crop)) return [];
    done.add(crop);
    return mergeRows_(
      crop,
      crop.from.map((title) => old[titles.indexOf(title)]),
    );
  });

  const columns = Object.keys(COLUMNS);
  const tab = ss.insertSheet("Plants tidy", plants.getIndex());
  const size = 1 + rows.length + 100; // the header, and room for 100 more crops
  tab.deleteRows(size + 1, tab.getMaxRows() - size);
  tab.deleteColumns(columns.length + 1, tab.getMaxColumns() - columns.length);

  // Text format comes first, or Google Sheets turns 10-12 into a date.
  tab.getRange(1, 1, size, columns.length - 1).setNumberFormat("@");
  const toCells = (read) =>
    rows.map((row) => columns.map((name) => read(row, name)));
  tab
    .getRange(2, 1, rows.length, columns.length)
    .setValues(toCells(({ values }, name) => values[name] || ""))
    .setNotes(toCells(({ notes }, name) => notes[name] || ""))
    .setBackgrounds(
      toCells(({ notes }, name) => (notes[name] ? YELLOW : null)),
    );
  setUpColumns_(tab);

  const yellow = rows.flatMap(({ notes }) => Object.keys(notes)).length;
  console.log(
    `${old.length} rows became ${rows.length} crops. ${yellow} yellow cells to look at.`,
  );
}

/** Puts the tidy tab in use and keeps the old one as "Plants old". */
function useTidyTab() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const tidy = ss.getSheetByName("Plants tidy");
  ss.getSheetByName("Plants").setName("Plants old");
  tidy.setName("Plants");
  tidy
    .getRange(2, 1, tidy.getMaxRows() - 1, tidy.getMaxColumns())
    .setBackground(null)
    .clearNote();
}

/** The new row of a crop, with a note for every cell that needs a decision. */
function mergeRows_({ title, from, set = {}, ask = {}, names = [] }, rows) {
  const values = { ...rows[0], ...set, title };
  values.edibleParts = values.edibleParts.replace(/, [a-z]/g, (start) =>
    start.toUpperCase(),
  );
  values.otherNames = [...from.filter((name) => name !== title), ...names].join(
    ", ",
  );

  const notes = { ...ask };
  for (const name of ["planting", "water", "difficulty"]) {
    const agree = rows.filter((row) => row[name] === values[name]);
    if (agree.length > rows.length / 2) continue;
    notes[name] = [
      ...(ask[name] ? [ask[name], ""] : []),
      "The old rows said:",
      ...rows.map((row) => `${row[name]}: ${row.title}`),
    ].join("\n");
  }
  return { values, notes };
}

/** Headers with help, dropdowns, and pink for cells that are still empty. */
function setUpColumns_(tab) {
  const size = tab.getMaxRows();
  const columns = Object.keys(COLUMNS);
  columns.forEach((name, i) => {
    const { help, rule, width = 150 } = COLUMNS[name];
    const cells = tab.getRange(2, i + 1, size - 1);
    tab
      .getRange(1, i + 1)
      .setValue(name)
      .setNote(help);
    tab.setColumnWidth(i + 1, width);
    if (rule) {
      cells.setDataValidation(rule(cells.getCell(1, 1).getA1Notation()));
    }
  });

  // The app leaves a new crop out until A to O are filled in.
  const stillEmpty = SpreadsheetApp.newConditionalFormatRule()
    .whenFormulaSatisfied('=AND(A2="", COUNTA($A2:$O2)>0)')
    .setBackground(PINK)
    .setRanges([tab.getRange(2, 1, size - 1, 15)])
    .build();
  tab.setConditionalFormatRules([stillEmpty]);

  tab
    .getRange(1, 1, size, columns.length)
    .setWrap(true)
    .setVerticalAlignment("top")
    .createFilter();
  tab.setFrozenRows(1);
  tab.setFrozenColumns(1);
  tab
    .getRange(1, 1, 1, columns.length)
    .setFontWeight("bold")
    .protect()
    .setDescription("The app finds the columns by these names.")
    .setWarningOnly(true);
}

function listRule_(values, { orOther = false } = {}) {
  return SpreadsheetApp.newDataValidation()
    .requireValueInList(values)
    .setAllowInvalid(orOther)
    .build();
}

function textRule_(cell, pattern, help) {
  return formulaRule_(`=REGEXMATCH(${cell}&"", "^(${pattern})$")`, help);
}

function formulaRule_(formula, help) {
  return SpreadsheetApp.newDataValidation()
    .requireFormulaSatisfied(formula)
    .setAllowInvalid(false)
    .setHelpText(help)
    .build();
}
