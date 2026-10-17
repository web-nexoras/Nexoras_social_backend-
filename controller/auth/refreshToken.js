const jwt = require("jsonwebtoken");
const userSchema = require("../../models/User");
const { generateAccessToken, generateRefreshToken, hashToken } = require("../../helpers/authUtils");

// ---------------- Refresh Token Controller
const refreshToken = async (req, res) => {
  const token = req.cookies?.refTkn;

  try {
    // -------- Validate refresh token
    if (!token) return res.status(401).json({ success: false, message: "Refresh token is required" });
    const decoded = jwt.verify(token, process.env.JWT_REFRESH_SEC || process.env.JWT_SEC);

    // -------- Confirm token has not been revoked
    const user = await userSchema.findById(decoded.sub).select("+refreshTokenHash");
    if (!user || user.refreshTokenHash !== hashToken(token)) {
      return res.status(401).json({ success: false, message: "Refresh token is invalid or revoked" });
    }

    // -------- Rotate tokens
    const accessToken = generateAccessToken(user);
    const nextRefreshToken = generateRefreshToken(user);
    user.refreshTokenHash = hashToken(nextRefreshToken);
    await user.save({ validateBeforeSave: false });

    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    };
    return res
      .cookie("accTkn", accessToken, { ...cookieOptions, maxAge: 15 * 60 * 1000 })
      .cookie("refTkn", nextRefreshToken, { ...cookieOptions, maxAge: 15 * 24 * 60 * 60 * 1000 })
      .status(200)
      .json({ success: true, message: "Token refreshed successfully" });
  } catch (error) {
    console.error("Refresh token error:", error.message);
    return res.status(401).json({ success: false, message: "Invalid or expired refresh token" });
  }
};

module.exports = { refreshToken };
