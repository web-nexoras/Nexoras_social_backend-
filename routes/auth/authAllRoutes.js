const express = require("express");
const router = express.Router();
const { signup } = require("../../controller/auth/signUp");
const { verifyOtp } = require("../../controller/auth/verifyOtp");
const { resendOtp } = require("../../controller/auth/resendOtp");
const { signin } = require("../../controller/auth/signIn");
const { logout } = require("../../controller/auth/logOut");
const { refreshToken } = require("../../controller/auth/refreshToken");
const { forgotPassword } = require("../../controller/auth/forgotPassword");
const { resetPassword } = require("../../controller/auth/resetPassword");
const { authMiddleware } = require("../../middlewre/authMiddleware");
const User = require("../../models/User");

router.post("/signup", signup);
router.post("/verify-otp", verifyOtp);
router.post("/resend-otp", resendOtp);
router.post("/signin", signin);
router.post("/signout", logout);
router.post("/refresh-token", refreshToken);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.post("/reset-password/:token", resetPassword);

router.get("/me", authMiddleware, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    return res.json({ success: true, user: { id: user.id, fullname: user.fullname, email: user.email, role: user.role, isVerified: user.isVerified } });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
