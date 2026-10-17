const jwt = require("jsonwebtoken");
const User = require("../models/User");

const authMiddleware = async (req, res, next) => {
  const token = req.cookies?.accTkn || req.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return res.status(401).json({ success: false, message: "Authentication required" });

  try {
    const payload = jwt.verify(token, process.env.JWT_SEC);
    const user = await User.findById(payload.sub).select("-password");
    if (!user) return res.status(401).json({ success: false, message: "User not found, token invalid" });

    req.user = user;
    return next();
  } catch (_error) {
    return res.status(401).json({ success: false, message: "Invalid or expired access token" });
  }
};

module.exports = { authMiddleware };
