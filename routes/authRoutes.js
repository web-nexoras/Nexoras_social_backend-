const express = require("express");
const auth = require("../controller/auth/authController");
const { authMiddleware } = require("../middlewre/authMiddleware");

const router = express.Router();
router.post("/register", auth.register);
router.post("/login", auth.login);
router.post("/refresh", auth.refresh);
router.post("/logout", auth.logout);
router.post("/verify-email", auth.verifyEmail);
router.post("/forgot-password", auth.forgotPassword);
router.post("/reset-password", auth.resetPassword);
router.get("/me", authMiddleware, auth.me);
module.exports = router;
