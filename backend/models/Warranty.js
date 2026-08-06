const mongoose = require("mongoose");

// Internal warranty/failure data per product-component. Joined against
// BOM (cost) and secondary-market parts resale value to figure out which
// failing components are worth a buy-back/refurb program.
const WarrantySchema = new mongoose.Schema(
  {
    sku: { type: String, required: true },
    component: { type: String, required: true }, // matches Product.components[].category
    unitsSold: { type: Number, required: true },
    warrantyClaims: { type: Number, required: true }
  },
  { timestamps: true }
);

WarrantySchema.index({ sku: 1, component: 1 }, { unique: true });

module.exports = mongoose.model("Warranty", WarrantySchema);
