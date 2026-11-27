const { redisClient } = require("../config/radisConfig");

const OTP_TTL_SECONDS = 10 * 60; // 10 minutes
const OTP_RESEND_COOLDOWN_SECONDS = 60; // 60 seconds
const OTP_MAX_ATTEMPTS = 5;

function isRedisEnabled() {
  return process.env.REDIS_ENABLED === "true" && redisClient && redisClient.isOpen;
}

const setOtp = async (email, hashedOtp) => {
  if (!isRedisEnabled()) return;
  await redisClient.set(`otp:${email.toLowerCase()}`, hashedOtp, { EX: OTP_TTL_SECONDS });
};

const getOtp = async (email) => {
  if (!isRedisEnabled()) return null;
  return redisClient.get(`otp:${email.toLowerCase()}`);
};

const deleteOtp = async (email) => {
  if (!isRedisEnabled()) return;
  await redisClient.del(`otp:${email.toLowerCase()}`);
};

module.exports = {
  setOtp,
  getOtp,
  deleteOtp,
  OTP_TTL_SECONDS,
  OTP_RESEND_COOLDOWN_SECONDS,
  OTP_MAX_ATTEMPTS,
  isRedisEnabled,
};
