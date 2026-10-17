const jwt = require("jsonwebtoken");

function authMiddleware(req, res, next) {
  const token = req.cookies?.accTkn || req.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return res.status(401).json({ success: false, message: "Authentication required" });
  try {
    const payload = jwt.verify(token, process.env.JWT_SEC);
    req.user = { id: payload.sub || payload._id, email: payload.email, role: payload.role };
    return next();
  } catch (_error) {
    return res.status(401).json({ success: false, message: "Invalid or expired access token" });
  }
}
module.exports = { authMiddleware };
