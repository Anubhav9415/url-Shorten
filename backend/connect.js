const mongoose = require("mongoose");

let isMongoConnected = false;

async function connectToMongoDB(url) {
  if (!url) {
    console.log("[Storage] No MONGO_URI provided. Using local persistent storage.");
    return false;
  }
  try {
    await mongoose.connect(url, {
      serverSelectionTimeoutMS: 2000, // Quickly fall back if MongoDB daemon is not running
    });
    isMongoConnected = true;
    console.log("MongoDB connected successfully");
    return true;
  } catch (err) {
    console.warn(`[Storage Warning] MongoDB connection failed (${err.message}). Using local persistent storage.`);
    isMongoConnected = false;
    return false;
  }
}

function getIsMongoConnected() {
  return isMongoConnected && mongoose.connection.readyState === 1;
}

module.exports = {
  connectToMongoDB,
  getIsMongoConnected,
};
