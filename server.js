require("dotenv").config();

const express = require("express");
const cors = require("cors");
const router = require("./routes");
const cookieParser = require("cookie-parser");
const dbConfig = require("./config/dbConfig");

const PORT = process.env.PORT || 8000;

// ------dns 
const app = express();

// ---------- CORS ----------
app.use(
  cors({
    origin: process.env.CLIENT_URL || true,
    credentials: true,
  })
);

// ---------- Middleware 
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
// ---------- Routes 
app.use(router);
async function start() {
  await dbConfig();
  app.listen(PORT, () => console.log(`Server is running on port ${PORT}`));
}

if (require.main === module) {
  start().catch((error) => {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  });
}

module.exports = app;
