/**
 * fuzzyMatchService.js
 * ---------------------
 * Stand-in for the PySpark "clean text + fuzzy-match SKUs" job.
 *
 * Responsibilities (Bronze -> Silver):
 *  1. Clean/normalize a raw scraped title.
 *  2. Fuzzy-match it against the internal product catalog (modelName)
 *     to find which SKU it refers to.
 *  3. For "parts" listings, keyword-match against known component
 *     categories to figure out which BOM line item the part is.
 *
 * Uses `string-similarity` (Dice coefficient) exactly like a PySpark UDF
 * would use a similarity library, just executed in Node instead of on a
 * Spark cluster -- same logic, different execution engine.
 */
const stringSimilarity = require("string-similarity");

const MATCH_THRESHOLD = 0.35; // minimum acceptable similarity to accept a SKU match

const COMPONENT_KEYWORDS = {
  motherboard: ["motherboard", "mainboard", "logic board", "main board"],
  display: ["display", "lcd", "screen", "panel", "assy", "retina"],
  battery: ["battery", "batt", "cell"],
  keyboard: ["keyboard", "palmrest", "kb "],
  ram: ["ram", "memory module", "memory"],
  storage: ["ssd", "nvme", "hdd", "storage drive", "storage"],
  chassis: ["chassis", "bottom case", "case cover", "housing"]
};

function normalizeTitle(title) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Finds the best-matching product SKU for a raw listing title.
 * @param {string} title raw scraped title
 * @param {Array<{sku, modelName}>} products internal catalog
 * @returns {{sku: string|null, modelName: string|null, confidence: number}}
 */
function matchProduct(title, products) {
  const normalizedTitle = normalizeTitle(title);
  const modelNames = products.map((p) => normalizeTitle(p.modelName));

  const { bestMatch, bestMatchIndex } = stringSimilarity.findBestMatch(normalizedTitle, modelNames);

  if (bestMatch.rating >= MATCH_THRESHOLD) {
    const product = products[bestMatchIndex];
    return { sku: product.sku, modelName: product.modelName, confidence: Number(bestMatch.rating.toFixed(3)) };
  }

  return { sku: null, modelName: null, confidence: Number(bestMatch.rating.toFixed(3)) };
}

/**
 * Detects which BOM component category a "parts" listing refers to,
 * using keyword matching (a lightweight stand-in for what would be an
 * NLP/entity-extraction step in a real pipeline).
 * @param {string} title raw scraped title
 * @returns {string|null} component category, or null if no keyword hits
 */
function matchComponentCategory(title) {
  const normalizedTitle = normalizeTitle(title);
  for (const [category, keywords] of Object.entries(COMPONENT_KEYWORDS)) {
    if (keywords.some((kw) => normalizedTitle.includes(kw))) {
      return category;
    }
  }
  return null;
}

/**
 * Runs the full Bronze -> Silver enrichment on a single raw listing.
 * @param {object} rawListing { title, price, condition, listingType, sourceUrl, scrapedAt }
 * @param {Array<{sku, modelName}>} products internal catalog
 * @returns {object} enriched listing fields to merge into the raw listing
 */
function enrichListing(rawListing, products) {
  const { sku, modelName, confidence } = matchProduct(rawListing.title, products);

  let matchedComponentCategory = null;
  if (rawListing.listingType === "parts" && sku) {
    matchedComponentCategory = matchComponentCategory(rawListing.title);
  }

  return {
    matchedSku: sku,
    matchedModelName: modelName,
    matchedComponentCategory,
    matchConfidence: confidence
  };
}

module.exports = {
  MATCH_THRESHOLD,
  normalizeTitle,
  matchProduct,
  matchComponentCategory,
  enrichListing
};
