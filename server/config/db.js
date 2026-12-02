const mongoose = require("mongoose");

let isConnected = false;

const connectDB = async () => {
  if (!process.env.MONGO_URI) {
    console.warn("MONGO_URI not set; running with in-memory contact fallback.");
    isConnected = false;
    return false;
  }

  try {
    await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 4000,
    });
    isConnected = true;
    console.log("MongoDB connected");
    return true;
  } catch (error) {
    console.warn("MongoDB unavailable; falling back to in-memory contact store.");
    isConnected = false;
    return false;
  }
};

const getDbStatus = () => isConnected && mongoose.connection.readyState === 1;

module.exports = { connectDB, getDbStatus };
