require("dotenv").config();

const express = require("express");
const cors = require("cors");
const router = require("./routes");
const cookieParser = require("cookie-parser");
const dbConfig = require("./config/dbConfig");
const swaggerSpec = require("./config/swagger");
const swaggerUi = require("swagger-ui-express");

const PORT = process.env.PORT || 8000;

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

// ---------- Swagger Docs ----------
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// ---------- Routes 
app.use(router);

async function start() {
  await dbConfig();
  if (process.env.REDIS_ENABLED === "true") {
    try {
      const { redisConfig } = require("./config/radisConfig");
      await redisConfig();
    } catch (error) {
      console.error("Redis startup failed, continuing without Redis:", error.message);
    }
  }
  app.listen(PORT, () => console.log(`Server is running on port ${PORT}`));
  console.log(`Swagger docs: http://localhost:${PORT}/api-docs`);
}

if (require.main === module) {
  start().catch((error) => {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  });
}

module.exports = app;
