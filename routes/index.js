const express = require("express");
const router = express.Router();

// ---------base url for all routes
const baseUrl = process.env.BASE_URL || "/api";

// ---------importing routes
const authRoutes = require("./auth/index");



router.use(baseUrl, authRoutes);


module.exports = router;
