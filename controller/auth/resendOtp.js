const userSchema = require("../../models/User");
const { mailSender } = require("../../helpers/email/mailservice");
const { generateOTP, hashToken, isValidEmail } = require("../../helpers/authUtils");
const { setOtp, OTP_TTL_SECONDS, OTP_RESEND_COOLDOWN_SECONDS } = require("../../helpers/otpStore");

// ---------------- Resend OTP Controller
const resendOtp = async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();

  try {
    // -------- Validate input
    if (!email) return res.status(400).json({ success: false, message: "Email is required" });
    if (!isValidEmail(email)) return res.status(400).json({ success: false, message: "Invalid email" });

    // -------- Find unverified user
    const user = await userSchema
      .findOne({ email, isVerified: false })
      .select("+otp +otpExpires +otpAttempts +otpLastSentAt");
    if (!user) return res.status(400).json({ success: false, message: "Invalid request or account already verified" });

    // -------- Enforce resend cooldown
    if (user.otpLastSentAt) {
      const elapsedSec = Math.floor((Date.now() - new Date(user.otpLastSentAt).getTime()) / 1000);
      if (elapsedSec < OTP_RESEND_COOLDOWN_SECONDS) {
        const retryAfterSeconds = OTP_RESEND_COOLDOWN_SECONDS - elapsedSec;
        return res.status(429).json({
          success: false,
          code: "OTP_COOLDOWN",
          retryAfterSeconds,
          message: `Please wait ${retryAfterSeconds}s before requesting another OTP.`,
        });
      }
    }

    // -------- Generate OTP, hash it, and reset attempts
    const otp = generateOTP();
    const hashedOtp = hashToken(otp);
    user.otp = hashedOtp;
    user.otpExpires = new Date(Date.now() + OTP_TTL_SECONDS * 1000);
    user.otpAttempts = 0;
    user.otpLastSentAt = new Date();
    await user.save({ validateBeforeSave: false });

    // -------- Mirror hashed OTP to Redis for auto-expiry (if enabled)
    await setOtp(email, hashedOtp);

    // -------- Send OTP
    await mailSender({ email: user.email, subject: "OTP Verification", otp });
    return res.status(200).json({
      success: true,
      message: "OTP sent successfully",
      cooldownSeconds: OTP_RESEND_COOLDOWN_SECONDS,
      // Dev-only: expose the OTP so verification works even when the address can't receive mail
      ...(process.env.NODE_ENV !== "production" ? { devOtp: otp } : {}),
    });
  } catch (error) {
    console.error("Resend OTP error:", error);
    return res.status(500).json({ success: false, message: "Could not send OTP. Check mail configuration." });
  }
};

module.exports = { resendOtp };
