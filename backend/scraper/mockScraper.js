/**
 * mockScraper.js
 * ----------------
 * Stand-in for the "Web Scraping Infrastructure (Scrapy)" module.
 *
 * In production this would be a set of Scrapy spiders hitting eBay /
 * secondary-market search result pages and yielding items. Since we can't
 * (and shouldn't) scrape live marketplaces here, this script generates
 * realistic, intentionally messy listing data -- typos, abbreviations,
 * inconsistent casing, "for parts" listings, unrelated noise -- and writes
 * it to data/mockScrapedListings.json, exactly as a Scrapy pipeline would
 * land raw items before they hit the Bronze layer.
 *
 * Run with: npm run scrape
 */
const fs = require("fs");
const path = require("path");

const wholeUnitTemplates = [
  (m) => `${m} Laptop i7 16GB 512GB - Good Condition`,
  (m) => `${m} - Used, Works Great, Some Scratches`,
  (m) => `${m} 16GB RAM 512GB SSD FAST SHIPPING`,
  (m) => `Refurbished ${m} Excellent Condition w/ Charger`,
  (m) => `${m} FOR PARTS OR REPAIR - Screen Cracked`,
  (m) => `${m} (2019) - Like New, Barely Used`,
  (m) => `${m} Laptop - Fair Condition - Battery Degraded`,
  (m) => `${m} Business Laptop Bundle Case + Charger`
];

const partsTemplates = {
  motherboard: [
    (m) => `${m} Motherboard Logic Board Replacement Part`,
    (m) => `OEM ${m} Mainboard - Untested FOR PARTS`,
    (m) => `${m} Motherboard w/ CPU - Pulled from Working Unit`
  ],
  display: [
    (m) => `${m} LCD Display Screen Assembly OEM New`,
    (m) => `${m} Display Panel Replacement - Grade A`,
    (m) => `Genuine ${m} Screen Assembly w/ Bezel`
  ],
  battery: [
    (m) => `${m} Replacement Battery Pack New OEM`,
    (m) => `${m} Battery - Genuine Cell Original`
  ],
  keyboard: [
    (m) => `${m} Backlit Keyboard Replacement US Layout`,
    (m) => `${m} Keyboard Palmrest Assembly OEM`
  ],
  ram: [
    (m) => `${m} 16GB RAM Memory Module Upgrade Kit`
  ],
  storage: [
    (m) => `${m} 512GB NVMe SSD Pulled Working`,
    (m) => `${m} SSD Storage Drive Replacement`
  ],
  chassis: [
    (m) => `${m} Bottom Case Chassis Cover Replacement`
  ]
};

const conditions = [
  "New",
  "Used - Like New",
  "Used - Good",
  "Used - Acceptable",
  "For parts or not working",
  "Refurbished"
];

// Introduces the kind of noisy variation you'd actually see scraped
// off a marketplace: random abbreviation, dropped words, casing quirks.
function messify(title) {
  let t = title;
  if (Math.random() < 0.3) t = t.replace("Assembly", "Assy");
  if (Math.random() < 0.2) t = t.toUpperCase();
  if (Math.random() < 0.2) t = t.replace("Replacement", "Replcmnt");
  if (Math.random() < 0.15) t = t.replace("Laptop", "Notebook");
  return t;
}

function priceForWholeUnit(msrp) {
  // Depreciation curve with noise: whole-unit resale is typically
  // 20-45% of MSRP for 2-6 year old laptops.
  const retention = 0.2 + Math.random() * 0.25;
  return Math.round(msrp * retention * (0.85 + Math.random() * 0.3));
}

function priceForPart(componentCost, category) {
  // Components hold value very differently: displays and batteries
  // retain a decent fraction of manufacturing cost as spare parts;
  // motherboards (often pulled from dead units) are cheap; RAM/SSD
  // hold value well because they're reusable/upgradable commodities.
  const retentionByCategory = {
    motherboard: 0.12,
    display: 0.55,
    battery: 0.45,
    keyboard: 0.3,
    ram: 0.6,
    storage: 0.5,
    chassis: 0.2
  };
  const base = retentionByCategory[category] ?? 0.3;
  const noisy = base * (0.7 + Math.random() * 0.6);
  return Math.round(componentCost * noisy);
}

function generateListings(products, count = { wholeUnitPerProduct: 10, partsPerComponent: 5 }) {
  const listings = [];
  let idCounter = 1;

  products.forEach((product) => {
    // Whole-unit listings
    for (let i = 0; i < count.wholeUnitPerProduct; i++) {
      const template = wholeUnitTemplates[Math.floor(Math.random() * wholeUnitTemplates.length)];
      const title = messify(template(product.modelName));
      const forParts = /for parts|repair|cracked/i.test(title);
      listings.push({
        title,
        price: forParts
          ? Math.round(priceForWholeUnit(product.msrp) * 0.35)
          : priceForWholeUnit(product.msrp),
        condition: forParts ? "For parts or not working" : conditions[Math.floor(Math.random() * (conditions.length - 1))],
        listingType: "whole_unit",
        sourceUrl: `https://www.ebay.com/itm/mock-${idCounter++}`
      });
    }

    // Parts listings, per component
    product.components.forEach((component) => {
      const templates = partsTemplates[component.category] || [];
      for (let i = 0; i < count.partsPerComponent; i++) {
        if (templates.length === 0) continue;
        const template = templates[Math.floor(Math.random() * templates.length)];
        const title = messify(template(product.modelName));
        listings.push({
          title,
          price: priceForPart(component.cost, component.category),
          condition: conditions[Math.floor(Math.random() * conditions.length)],
          listingType: "parts",
          sourceUrl: `https://www.ebay.com/itm/mock-${idCounter++}`
        });
      }
    });
  });

  // A handful of noisy / unrelated listings that should NOT match any SKU
  // (simulates real-world scrape noise the fuzzy-match layer must reject).
  const noise = [
    "Acer Chromebook 314 - Used, Good Condition",
    "Samsung Galaxy Book Pro Charger OEM",
    "Generic 65W USB-C Laptop Charger Universal",
    "Microsoft Surface Laptop 3 Screen Assembly",
    "Vintage Toshiba Satellite Laptop - AS IS",
    "Laptop Cooling Pad with RGB Fan - New"
  ];
  noise.forEach((title) => {
    listings.push({
      title,
      price: Math.round(20 + Math.random() * 200),
      condition: conditions[Math.floor(Math.random() * conditions.length)],
      listingType: Math.random() < 0.5 ? "whole_unit" : "parts",
      sourceUrl: `https://www.ebay.com/itm/mock-${idCounter++}`
    });
  });

  return listings.map((l) => ({ ...l, scrapedAt: new Date().toISOString() }));
}

function run() {
  const bomPath = path.join(__dirname, "..", "data", "mockBOM.json");
  const outPath = path.join(__dirname, "..", "data", "mockScrapedListings.json");
  const products = JSON.parse(fs.readFileSync(bomPath, "utf-8"));

  const listings = generateListings(products);
  fs.writeFileSync(outPath, JSON.stringify(listings, null, 2));
  console.log(`[mockScraper] Spider run complete. Wrote ${listings.length} listings -> ${outPath}`);
}

if (require.main === module) {
  run();
}

module.exports = { run, generateListings };
