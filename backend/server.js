require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");

const productsRouter = require("./routes/products");
const listingsRouter = require("./routes/listings");
const analyticsRouter = require("./routes/analytics");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "echochain-backend" });
});

app.use("/api/products", productsRouter);
app.use("/api/listings", listingsRouter);
app.use("/api/analytics", analyticsRouter);

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`[EchoChain] API server running on http://localhost:${PORT}`);
  });
});
