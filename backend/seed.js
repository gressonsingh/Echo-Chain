/**
 * seed.js
 * --------
 * Runs the full EchoChain pipeline end-to-end and populates MongoDB:
 *
 *   1. Bronze : load internal BOM + warranty JSON, run the mock scraper
 *               to (re)generate raw secondary-market listings.
 *   2. Silver : fuzzy-match every listing against the product catalog,
 *               enrich with matchedSku / matchedComponentCategory.
 *   3. Gold   : aggregate matched listings + warranty data per SKU into
 *               a CircularityScore document (what the dashboard reads).
 *
 * Usage: npm run seed   (requires MongoDB reachable via MONGO_URI)
 */
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const connectDB = require("./config/db");

const Product = require("./models/Product");
const Warranty = require("./models/Warranty");
const Listing = require("./models/Listing");
const CircularityScore = require("./models/CircularityScore");

const { run: runScraper } = require("./scraper/mockScraper");
const { enrichListing } = require("./services/fuzzyMatchService");
const { computeCircularityScore } = require("./services/circularityService");

async function seed() {
  await connectDB();

  console.log("\n[Seed] --- Bronze layer: loading internal + scraped data ---");
  const bomData = JSON.parse(fs.readFileSync(path.join(__dirname, "data", "mockBOM.json"), "utf-8"));
  const warrantyData = JSON.parse(
    fs.readFileSync(path.join(__dirname, "data", "mockWarranty.json"), "utf-8")
  );

  // (Re)run the mock Scrapy spider so listing data is fresh each seed run.
  runScraper();
  const rawListings = JSON.parse(
    fs.readFileSync(path.join(__dirname, "data", "mockScrapedListings.json"), "utf-8")
  );

  await Promise.all([
    Product.deleteMany({}),
    Warranty.deleteMany({}),
    Listing.deleteMany({}),
    CircularityScore.deleteMany({})
  ]);

  const products = await Product.insertMany(bomData);
  const warranties = await Warranty.insertMany(warrantyData);
  console.log(`[Seed] Loaded ${products.length} products, ${warranties.length} warranty records.`);

  console.log("\n[Seed] --- Silver layer: fuzzy-matching listings against SKU catalog ---");
  const catalogForMatching = products.map((p) => ({ sku: p.sku, modelName: p.modelName }));
  const enrichedListings = rawListings.map((raw) => ({
    ...raw,
    ...enrichListing(raw, catalogForMatching)
  }));
  const insertedListings = await Listing.insertMany(enrichedListings);

  const matchedCount = insertedListings.filter((l) => l.matchedSku).length;
  console.log(
    `[Seed] Matched ${matchedCount}/${insertedListings.length} listings to a known SKU ` +
      `(${insertedListings.length - matchedCount} correctly rejected as noise/unmatched).`
  );

  console.log("\n[Seed] --- Gold layer: computing Circularity Scores per SKU ---");
  const warrantyBySku = warranties.reduce((acc, w) => {
    acc[w.sku] = acc[w.sku] || [];
    acc[w.sku].push(w);
    return acc;
  }, {});
  const listingsBySku = insertedListings.reduce((acc, l) => {
    if (!l.matchedSku) return acc;
    acc[l.matchedSku] = acc[l.matchedSku] || [];
    acc[l.matchedSku].push(l);
    return acc;
  }, {});

  const goldDocs = products.map((product) =>
    computeCircularityScore(product, warrantyBySku[product.sku] || [], listingsBySku[product.sku] || [])
  );

  await CircularityScore.insertMany(goldDocs);

  console.log("[Seed] Circularity Scores:");
  goldDocs
    .sort((a, b) => b.circularityScore - a.circularityScore)
    .forEach((g) =>
      console.log(
        `   ${g.modelName.padEnd(32)} score=${String(g.circularityScore).padStart(3)}  ` +
          `diversion=${g.landfillDiversionPotential.padEnd(6)}  resaleRetention=${(g.resaleRetention * 100).toFixed(1)}%`
      )
    );

  console.log("\n[Seed] Done. Start the API with `npm start` (or `npm run dev`).");
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("[Seed] Failed:", err);
  process.exit(1);
});
