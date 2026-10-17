const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const User = require("../../models/User");
const { hashToken, createAccessToken, createRefreshToken, createOpaqueToken, setAuthCookies, clearAuthCookies } = require("../../helpers/authUtils");
const { sendAuthEmail } = require("../../helpers/email/mailservice");

const publicUser = (user) => ({ id: user.id, name: user.name, email: user.email, isEmailVerified: user.isEmailVerified });
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const issueSession = async (user, res) => {
  const accessToken = createAccessToken(user);
  const refreshToken = createRefreshToken(user);
  user.refreshTokenHash = hashToken(refreshToken);
  await user.save({ validateBeforeSave: false });
  setAuthCookies(res, accessToken, refreshToken);
};

exports.register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  if (!name?.trim() || !email || !password) return res.status(400).json({ success: false, message: "Name, email and password are required" });
  if (password.length < 8) return res.status(400).json({ success: false, message: "Password must be at least 8 characters" });
  const normalizedEmail = email.trim().toLowerCase();
  if (await User.exists({ email: normalizedEmail })) return res.status(409).json({ success: false, message: "An account with this email already exists" });
  const verificationToken = createOpaqueToken();
  const user = await User.create({ name: name.trim(), email: normalizedEmail, password, emailVerificationToken: hashToken(verificationToken), emailVerificationExpires: Date.now() + 24 * 60 * 60 * 1000 });
  const verifyUrl = `${process.env.CLIENT_URL || "http://localhost:3000"}/verify-email?token=${verificationToken}&email=${encodeURIComponent(user.email)}`;
  try { await sendAuthEmail({ to: user.email, subject: "Verify your email", text: `Verify your email: ${verifyUrl}` }); }
  catch (error) { console.error("Verification email failed:", error.message); }
  await issueSession(user, res);
  return res.status(201).json({ success: true, message: "Account created. Check your email to verify it.", user: publicUser(user) });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ success: false, message: "Email and password are required" });
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+password +refreshTokenHash");
  if (!user || !(await user.comparePassword(password))) return res.status(401).json({ success: false, message: "Invalid email or password" });
  await issueSession(user, res);
  return res.json({ success: true, message: "Logged in", user: publicUser(user) });
});

exports.refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.refTkn;
  if (!token) return res.status(401).json({ success: false, message: "Refresh token is missing" });
  let payload;
  try { payload = jwt.verify(token, process.env.JWT_REFRESH_SEC); }
  catch (_error) { clearAuthCookies(res); return res.status(401).json({ success: false, message: "Invalid or expired refresh token" }); }
  const user = await User.findById(payload.sub).select("+refreshTokenHash");
  if (!user || !user.refreshTokenHash || user.refreshTokenHash !== hashToken(token)) { clearAuthCookies(res); return res.status(401).json({ success: false, message: "Refresh token has been revoked" }); }
  await issueSession(user, res);
  return res.json({ success: true, message: "Session refreshed" });
});

exports.logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.refTkn;
  if (token) {
    try {
      const payload = jwt.verify(token, process.env.JWT_REFRESH_SEC);
      await User.findByIdAndUpdate(payload.sub, { $unset: { refreshTokenHash: 1 } });
    } catch (_error) { /* Expired tokens need no database update. */ }
  }
  clearAuthCookies(res);
  return res.json({ success: true, message: "Logged out" });
});

exports.me = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ success: false, message: "User not found" });
  return res.json({ success: true, user: publicUser(user) });
});

exports.verifyEmail = asyncHandler(async (req, res) => {
  const tokenHash = hashToken(req.body.token || req.query.token || "");
  const user = await User.findOne({ email: String(req.body.email || req.query.email || "").toLowerCase(), emailVerificationToken: tokenHash, emailVerificationExpires: { $gt: new Date() } }).select("+emailVerificationToken +emailVerificationExpires");
  if (!user) return res.status(400).json({ success: false, message: "Verification link is invalid or expired" });
  user.isEmailVerified = true;
  user.emailVerificationToken = undefined;
  user.emailVerificationExpires = undefined;
  await user.save();
  return res.json({ success: true, message: "Email verified" });
});

exports.forgotPassword = asyncHandler(async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const user = await User.findOne({ email }).select("+passwordResetToken +passwordResetExpires");
  const message = "If an account exists for this email, a reset link has been sent";
  if (!user) return res.json({ success: true, message });
  const token = createOpaqueToken();
  user.passwordResetToken = hashToken(token);
  user.passwordResetExpires = Date.now() + 60 * 60 * 1000;
  await user.save({ validateBeforeSave: false });
  const resetUrl = `${process.env.CLIENT_URL || "http://localhost:3000"}/reset-password?token=${token}&email=${encodeURIComponent(email)}`;
  await sendAuthEmail({ to: email, subject: "Reset your password", text: `Reset your password: ${resetUrl}` });
  return res.json({ success: true, message });
});

exports.resetPassword = asyncHandler(async (req, res) => {
  const { token, password, email } = req.body;
  if (!token || !password || password.length < 8) return res.status(400).json({ success: false, message: "A valid token and password of at least 8 characters are required" });
  const user = await User.findOne({ email: String(email || "").toLowerCase(), passwordResetToken: hashToken(token), passwordResetExpires: { $gt: new Date() } }).select("+password +passwordResetToken +passwordResetExpires");
  if (!user) return res.status(400).json({ success: false, message: "Reset link is invalid or expired" });
  user.password = password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  user.refreshTokenHash = undefined;
  await user.save();
  clearAuthCookies(res);
  return res.json({ success: true, message: "Password reset successfully. Please log in again." });
});
