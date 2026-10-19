const jwt = require("jsonwebtoken");
const jwksClient = require("jwks-rsa");
const User = require("../../models/User");
const { generateAccessToken, generateRefreshToken, hashToken } = require("../../helpers/authUtils");
const { safeSet } = require("../../helpers/redis");

const client = jwksClient({
  jwksUri: `https://${process.env.AUTH0_DOMAIN}/.well-known/jwks.json`,
  cache: true,
  rateLimit: true,
});

const getKey = (header, callback) => {
  client.getSigningKey(header.kid, (err, key) => {
    if (err) return callback(err);
    callback(null, key.getPublicKey());
  });
};

const verifyAuth0Token = (token) =>
  new Promise((resolve, reject) => {
    jwt.verify(
      token,
      getKey,
      {
        audience: process.env.AUTH0_CLIENT_ID,
        issuer: `https://${process.env.AUTH0_DOMAIN}/`,
        algorithms: ["RS256"],
      },
      (err, decoded) => (err ? reject(err) : resolve(decoded)),
    );
  });

const oauthAuth0 = async (req, res) => {
  const { idToken } = req.body;
  if (!idToken) return res.status(400).json({ success: false, message: "Auth0 token required" });

  try {
    const decoded = await verifyAuth0Token(idToken);
    const email = decoded.email?.toLowerCase();
    if (!email) return res.status(400).json({ success: false, message: "Email not provided by Auth0" });

    const fullname = decoded.name || decoded.nickname || email.split("@")[0];
    const avatar = decoded.picture || null;

    let user = await User.findOne({ email });

    if (!user) {
      // New user via OAuth — email is verified by Auth0, pending admin approval
      user = await User.create({
        fullname,
        email,
        password: Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2) + "A1!",
        avatar,
        role: "user",
        isVerified: true,
        isApproved: false,
        status: "pending",
      });
      return res.status(403).json({
        success: false,
        message: "Account created. Pending admin approval. You can log in once approved.",
        pending: true,
      });
    }

    // Existing user — check approval (admins bypass)
    const isAdmin = user.role === "admin";
    if (!isAdmin) {
      const approvalStatus = user.status || (user.isApproved ? "approved" : "pending");
      if (approvalStatus === "rejected") {
        return res.status(403).json({ success: false, message: "Your account was rejected by the admin." });
      }
      if (approvalStatus !== "approved" || !user.isApproved) {
        return res.status(403).json({ success: false, message: "Your account is waiting for admin approval." });
      }
    }

    // Update avatar if changed
    if (avatar && avatar !== user.avatar) {
      user.avatar = avatar;
      await user.save({ validateBeforeSave: false });
    }

    // Issue tokens
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);
    user.refreshTokenHash = hashToken(refreshToken);
    await user.save({ validateBeforeSave: false });

    const cachedUser = {
      _id: user._id, fullname: user.fullname, email: user.email, role: user.role,
      avatar: user.avatar, address: user.address, isVerified: user.isVerified,
      isApproved: user.isApproved, isActive: user.isActive,
    };
    await safeSet(`authuser:${user._id}`, JSON.stringify(cachedUser), { EX: 60 });

    const { getCookieOptions } = require("../../helpers/cookieOptions");
    const cookieOptions = getCookieOptions();
    return res
      .status(200)
      .cookie("accTkn", accessToken, { ...cookieOptions, maxAge: 15 * 60 * 1000 })
      .cookie("refTkn", refreshToken, { ...cookieOptions, maxAge: 15 * 24 * 60 * 60 * 1000 })
      .json({
        success: true,
        message: "Login successful",
        accessToken,
        refreshToken,
        user: { _id: user._id, fullname: user.fullname, email: user.email, role: user.role, avatar: user.avatar, address: user.address, isVerified: user.isVerified, isApproved: user.isApproved, isActive: user.isActive },
      });
  } catch (error) {
    console.error("Auth0 OAuth error:", error.message);
    return res.status(401).json({ success: false, message: "Invalid Auth0 token" });
  }
};

module.exports = { oauthAuth0 };
