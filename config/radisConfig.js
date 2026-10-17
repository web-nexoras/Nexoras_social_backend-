const { createClient } = require("redis");

const redisClient = createClient({
  url: process.env.REDIS_URL || "redis://127.0.0.1:6379",
});

redisClient.on("ready", () => {
  console.log("Redis connected and ready");
});

redisClient.on("error", (error) => {
  console.error("Redis connection error:", error.message);
});

const redisConfig = async () => {
  if (!redisClient.isOpen) {
    await redisClient.connect();
  }
  return redisClient;
};

module.exports = { redisConfig, redisClient };
0;