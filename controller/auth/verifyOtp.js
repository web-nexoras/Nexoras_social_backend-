const userSchema = require("../../models/User");
const { hashToken } = require("../../helpers/authUtils");
const { getOtp, deleteOtp, isRedisEnabled, OTP_MAX_ATTEMPTS } = require("../../helpers/otpStore");

// ---------------- Verify OTP Controller
const verifyOtp = async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const otp = String(req.body.otp || "").trim();

  try {
    // -------- Validate input
    if (!email || !otp) return res.status(400).json({ success: false, message: "Email and OTP are required" });

    const user = await userSchema
      .findOne({ email, isVerified: false })
      .select("+otp +otpExpires +otpAttempts");

    if (!user) return res.status(400).json({ success: false, message: "Invalid OTP or user already verified" });

    if ((user.otpAttempts || 0) >= OTP_MAX_ATTEMPTS) {
      return res.status(429).json({
        success: false,
        code: "OTP_MAX_ATTEMPTS",
        message: "Too many invalid OTP attempts. Please request a new OTP.",
      });
    }

    const hashedInput = hashToken(otp);
    let isValid = false;

    if (isRedisEnabled()) {
      const redisOtp = await getOtp(email);
      isValid = !!redisOtp && redisOtp === hashedInput;
    } else {
      isValid = !!user.otp && user.otp === hashedInput && !!user.otpExpires && user.otpExpires > new Date();
    }

    if (!isValid) {
      user.otpAttempts = (user.otpAttempts || 0) + 1;
      if (user.otpAttempts >= OTP_MAX_ATTEMPTS) {
        user.otp = undefined;
        user.otpExpires = undefined;
        await user.save({ validateBeforeSave: false });
        await deleteOtp(email);
        return res.status(429).json({
          success: false,
          code: "OTP_MAX_ATTEMPTS",
          message: "Too many invalid OTP attempts. Please request a new OTP.",
        });
      }
      await user.save({ validateBeforeSave: false });
      const remaining = OTP_MAX_ATTEMPTS - user.otpAttempts;
      return res.status(400).json({
        success: false,
        message: `Invalid or expired OTP. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`,
      });
    }

    // -------- Mark email as verified and account active immediately
    user.isVerified = true;
    user.status = "active";
    user.isActive = true;
    user.otp = undefined;
    user.otpExpires = undefined;
    user.otpAttempts = 0;
    user.otpLastSentAt = undefined;
    await user.save();

    await deleteOtp(email);

    return res.status(200).json({
      success: true,
      message: "Email verified! Your account is now active. You can sign in.",
    });
  } catch (error) {
    console.error("OTP verification error:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

module.exports = { verifyOtp };
