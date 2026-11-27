const { getRedisClient } = require("../helpers/redis");

// In-memory fallback store when Redis is unavailable so auth rate limits still hold.
const memoryStore = new Map();

function checkMemoryLimit(key, windowSeconds, max) {
  const now = Date.now();
  const entry = memoryStore.get(key);
  if (!entry || entry.expiresAt <= now) {
    memoryStore.set(key, { count: 1, expiresAt: now + windowSeconds * 1000 });
    // Prevent unbounded growth
    if (memoryStore.size > 5000) {
      for (const [k, v] of memoryStore) {
        if (v.expiresAt <= now) memoryStore.delete(k);
      }
    }
    return 1;
  }
  entry.count += 1;
  return entry.count;
}

// Redis-backed rate limiter (falls back to in-memory limiter if Redis is unavailable).
const redisRateLimit = ({ windowSeconds = 60, max = 20, keyPrefix = "rl" } = {}) => {
  return async (req, res, next) => {
    const ip = req.ip || req.connection?.remoteAddress || "unknown";
    const key = `${keyPrefix}:${ip}:${req.path}`;
    const redis = getRedisClient();

    try {
      let count;
      if (redis) {
        count = await redis.incr(key);
        if (count === 1) await redis.expire(key, windowSeconds);
      } else {
        count = checkMemoryLimit(key, windowSeconds, max);
      }

      if (count > max) {
        return res.status(429).json({
          success: false,
          message: "Too many requests. Please try again later.",
        });
      }
      next();
    } catch (error) {
      console.error("Rate limit error:", error.message);
      next();
    }
  };
};

module.exports = { redisRateLimit };
