const express = require("express");
const Product = require("../models/Product");

const router = express.Router();

// GET /api/products - full internal catalog (BOM)
router.get("/", async (req, res) => {
  try {
    const products = await Product.find({}).sort({ modelName: 1 });
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/products/:sku
router.get("/:sku", async (req, res) => {
  try {
    const product = await Product.findOne({ sku: req.params.sku });
    if (!product) return res.status(404).json({ error: "Product not found" });
    res.json(product);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
