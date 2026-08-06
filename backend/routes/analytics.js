const express = require("express");
const fs = require("fs");
const path = require("path");

const Product = require("../models/Product");
const Warranty = require("../models/Warranty");
const Listing = require("../models/Listing");
const CircularityScore = require("../models/CircularityScore");

const { run: runScraper } = require("../scraper/mockScraper");
const { enrichListing } = require("../services/fuzzyMatchService");
const { computeCircularityScore } = require("../services/circularityService");

const router = express.Router();

// GET /api/analytics/circularity - Gold layer, one row per SKU (dashboard home view)
router.get("/circularity", async (req, res) => {
  try {
    const scores = await CircularityScore.find({}).sort({ circularityScore: -1 });
    res.json(scores);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/analytics/circularity/:sku - drill-down: full component breakdown for one product
router.get("/circularity/:sku", async (req, res) => {
  try {
    const score = await CircularityScore.findOne({ sku: req.params.sku });
    if (!score) return res.status(404).json({ error: "No circularity score for this SKU" });
    res.json(score);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/analytics/summary - portfolio-level KPIs for the dashboard header
router.get("/summary", async (req, res) => {
  try {
    const scores = await CircularityScore.find({});
    const listingStats = await Listing.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          matched: { $sum: { $cond: [{ $ne: ["$matchedSku", null] }, 1, 0] } }
        }
      }
    ]);

    const avgScore = scores.length
      ? Math.round(scores.reduce((s, x) => s + x.circularityScore, 0) / scores.length)
      : 0;
    const highDiversionCount = scores.filter((s) => s.landfillDiversionPotential === "High").length;
    const stats = listingStats[0] || { total: 0, matched: 0 };

    res.json({
      productCount: scores.length,
      avgCircularityScore: avgScore,
      highDiversionCount,
      totalListings: stats.total,
      matchedListings: stats.matched,
      matchRate: stats.total ? Number((stats.matched / stats.total).toFixed(3)) : 0
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/analytics/refresh - re-runs the whole pipeline on demand:
// simulates a scheduled Scrapy run + Databricks workflow job.
router.post("/refresh", async (req, res) => {
  try {
    runScraper();
    const rawListings = JSON.parse(
      fs.readFileSync(path.join(__dirname, "..", "data", "mockScrapedListings.json"), "utf-8")
    );

    const products = await Product.find({});
    const warranties = await Warranty.find({});

    const catalogForMatching = products.map((p) => ({ sku: p.sku, modelName: p.modelName }));
    const enrichedListings = rawListings.map((raw) => ({
      ...raw,
      ...enrichListing(raw, catalogForMatching)
    }));

    await Listing.deleteMany({});
    const insertedListings = await Listing.insertMany(enrichedListings);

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

    await CircularityScore.deleteMany({});
    await CircularityScore.insertMany(goldDocs);

    res.json({
      message: "Pipeline refreshed",
      listingsScraped: insertedListings.length,
      matched: insertedListings.filter((l) => l.matchedSku).length,
      scoresComputed: goldDocs.length
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
