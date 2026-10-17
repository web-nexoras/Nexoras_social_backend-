const express = require("express");
const router = express.Router();
const { authMiddleware } = require("../../middlewre/authMiddleware");
const { checkActive } = require("../../middlewre/checkActive");
const { adminOnly } = require("../../middlewre/adminOnly");

const { getAllUsers } = require("../../controller/user/getAllUsers");
const { getUserById } = require("../../controller/user/getUserById");
const { approveUser } = require("../../controller/user/approveUser");
const { rejectUser } = require("../../controller/user/rejectUser");
const { toggleActive } = require("../../controller/user/toggleActive");
const { deleteUser } = require("../../controller/user/deleteUser");

router.use(authMiddleware, checkActive);

// Self or admin can view a user
router.get("/:id", getUserById);

// Admin-only routes
router.get("/", adminOnly, getAllUsers);
router.patch("/:id/approve", adminOnly, approveUser);
router.patch("/:id/reject", adminOnly, rejectUser);
router.patch("/:id/toggle-active", adminOnly, toggleActive);
router.delete("/:id", adminOnly, deleteUser);

module.exports = router;
