const mongoose = require("mongoose");

// The "Gold layer": one pre-aggregated, executive-ready document per SKU.
// This is what the dashboard (the PowerBI-equivalent React app) queries
// directly, so drill-down views never have to re-run the pipeline.
const ComponentInsightSchema = new mongoose.Schema(
  {
    category: { type: String, required: true },
    name: { type: String, required: true },
    manufacturingCost: { type: Number, required: true },
    costShare: { type: Number, required: true }, // component cost / total BOM cost
    failureRate: { type: Number, required: true }, // warrantyClaims / unitsSold
    avgPartsResalePrice: { type: Number, default: null },
    partsListingCount: { type: Number, default: 0 },
    valueRetention: { type: Number, default: null }, // avgPartsResalePrice / manufacturingCost
    recommendation: { type: String, required: true } // e.g. "High buy-back potential"
  },
  { _id: false }
);

const CircularityScoreSchema = new mongoose.Schema(
  {
    sku: { type: String, required: true, unique: true },
    modelName: { type: String, required: true },
    category: { type: String, required: true },
    msrp: { type: Number, required: true },

    wholeUnitListingCount: { type: Number, default: 0 },
    avgWholeUnitResalePrice: { type: Number, default: null },
    resaleRetention: { type: Number, default: null }, // avgWholeUnitResalePrice / msrp

    weightedFailureRate: { type: Number, required: true },
    avgPartsValueRetention: { type: Number, default: null },

    circularityScore: { type: Number, required: true }, // 0-100
    landfillDiversionPotential: { type: String, required: true }, // Low/Medium/High

    components: { type: [ComponentInsightSchema], required: true },

    computedAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

module.exports = mongoose.model("CircularityScore", CircularityScoreSchema);
