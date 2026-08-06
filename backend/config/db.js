const mongoose = require("mongoose");

async function connectDB() {
  const uri = process.env.MONGO_URI || "mongodb+srv://gressonsingh_db_user:G7s00oh4lOgpxuqT@cluster0.hrqez1t.mongodb.net";
  try {
    await mongoose.connect(uri);
    console.log(`[EchoChain] MongoDB connected -> ${uri}`);
  } catch (err) {
    console.error("[EchoChain] MongoDB connection error:", err.message);
    console.error(
      "[EchoChain] Make sure MongoDB is running locally, or set MONGO_URI in .env to an Atlas connection string."
    );
    process.exit(1);
  }
}

module.exports = connectDB;
