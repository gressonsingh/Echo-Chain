const mongoose = require("mongoose");

// Represents the internal, "rigid" manufacturing system-of-record:
// SKU + Bill of Materials (BOM). This is the clean, structured side
// of the Lakehouse join.
const ComponentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    // normalized category used for keyword-based matching against
    // messy secondary-market listing titles (e.g. "display", "motherboard")
    category: { type: String, required: true },
    cost: { type: Number, required: true } // manufacturing cost, USD
  },
  { _id: false }
);

const ProductSchema = new mongoose.Schema(
  {
    sku: { type: String, required: true, unique: true },
    modelName: { type: String, required: true },
    category: { type: String, required: true }, // e.g. Laptop, Smartphone
    msrp: { type: Number, required: true },
    launchYear: { type: Number, required: true },
    components: { type: [ComponentSchema], required: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Product", ProductSchema);
