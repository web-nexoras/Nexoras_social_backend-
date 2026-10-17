const jwt = require("jsonwebtoken");
const User = require("../../models/User");
const { generateAccessToken, generateRefreshToken, hashToken } = require("../../helpers/authUtils");

const refreshToken = async (req, res) => {
  const token = req.cookies?.refTkn;
  if (!token) return res.status(401).json({ success: false, message: "Refresh token is required" });
  try {
    const payload = jwt.verify(token, process.env.JWT_REFRESH_SEC || process.env.JWT_SEC);
    const user = await User.findById(payload.sub).select("+refreshTokenHash");
    if (!user || user.refreshTokenHash !== hashToken(token)) return res.status(401).json({ success: false, message: "Refresh token has been revoked" });
    const accessToken = generateAccessToken(user);
    const nextRefreshToken = generateRefreshToken(user);
    user.refreshTokenHash = hashToken(nextRefreshToken);
    await user.save({ validateBeforeSave: false });
    const opts = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/" };
    res.cookie("accTkn", accessToken, { ...opts, maxAge: 15 * 60 * 1000 });
    res.cookie("refTkn", nextRefreshToken, { ...opts, maxAge: 15 * 24 * 60 * 60 * 1000 });
    return res.json({ success: true, message: "Session refreshed" });
  } catch (_error) {
    return res.status(401).json({ success: false, message: "Invalid or expired refresh token" });
  }
};
module.exports = { refreshToken };
