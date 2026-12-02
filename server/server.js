const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const { connectDB, getDbStatus } = require("./config/db");

dotenv.config();
connectDB();

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ ok: true, dbConnected: getDbStatus() });
});

app.use("/api", require("./routes/contactRoutes"));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
