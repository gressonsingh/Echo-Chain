const express = require("express");
const Listing = require("../models/Listing");

const router = express.Router();

// GET /api/listings?sku=DELL-XPS15-9570&type=parts&component=display
// Returns matched secondary-market listings, with optional filters -
// this backs the "drill-down" table in the dashboard.
router.get("/", async (req, res) => {
  try {
    const { sku, type, component, unmatchedOnly } = req.query;
    const query = {};

    if (unmatchedOnly === "true") {
      query.matchedSku = null;
    } else if (sku) {
      query.matchedSku = sku;
    }
    if (type) query.listingType = type;
    if (component) query.matchedComponentCategory = component;

    const listings = await Listing.find(query).sort({ price: -1 }).limit(500);
    res.json(listings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
