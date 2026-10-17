const express = require("express");
const router = express.Router();

const { authMiddleware } = require("../../middlewre/authMiddleware");
const { checkActive } = require("../../middlewre/checkActive");

const { initSubscription } = require("../../controller/subscription/initSubscription");
const { demoConfirm } = require("../../controller/subscription/demoConfirm");
const { paymentSuccess } = require("../../controller/subscription/paymentSuccess");
const { paymentFail } = require("../../controller/subscription/paymentFail");
const { paymentCancel } = require("../../controller/subscription/paymentCancel");
const { mySubscriptions } = require("../../controller/subscription/mySubscriptions");

// Public gateway callbacks
router.post("/subscription/success", paymentSuccess);
router.post("/subscription/fail", paymentFail);
router.post("/subscription/cancel", paymentCancel);

// Protected
router.post("/subscription/init", authMiddleware, checkActive, initSubscription);
router.post("/subscription/demo-confirm", authMiddleware, checkActive, demoConfirm);
router.get("/my-subscriptions", authMiddleware, checkActive, mySubscriptions);

module.exports = router;
