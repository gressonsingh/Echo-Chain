const mongoose = require("mongoose");

// A single secondary-market listing (mock "eBay" data). Stores both the
// raw scraped fields (Bronze layer) and the enriched/matched fields
// written by the fuzzy-matching pipeline (Silver layer).
const ListingSchema = new mongoose.Schema(
  {
    // --- Bronze (raw scraped fields) ---
    title: { type: String, required: true },
    price: { type: Number, required: true },
    condition: { type: String, required: true },
    listingType: { type: String, enum: ["whole_unit", "parts"], required: true },
    sourceUrl: { type: String, required: true },
    scrapedAt: { type: Date, default: Date.now },

    // --- Silver (enriched by fuzzyMatchService) ---
    matchedSku: { type: String, default: null },
    matchedModelName: { type: String, default: null },
    matchedComponentCategory: { type: String, default: null }, // only for listingType = parts
    matchConfidence: { type: Number, default: 0 } // 0-1
  },
  { timestamps: true }
);

module.exports = mongoose.model("Listing", ListingSchema);
