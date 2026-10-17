const express = require("express");
const router = express.Router();

// ---------base url for all routes
const baseUrl = process.env.BASE_URL || "/api/v1";

// ---------importing routes
const authRoutes = require("./auth/index");
const friendsRoutes = require("./friends/index");

router.use(baseUrl, authRoutes);
router.use(`${baseUrl}/friends`, friendsRoutes);

module.exports = router;
