const express = require("express");
const router = express.Router();
const { authMiddleware } = require("../../middlewre/authMiddleware");
const { checkActive } = require("../../middlewre/checkActive");

const { createGroup } = require("../../controller/group/createGroup");
const { getAllGroups } = require("../../controller/group/getAllGroups");
const { getGroup } = require("../../controller/group/getGroup");
const { getGroupByConversation } = require("../../controller/group/getGroupByConversation");
const { updateGroup } = require("../../controller/group/updateGroup");
const { deleteGroup } = require("../../controller/group/deleteGroup");
const { addMembers } = require("../../controller/group/addMembers");
const { getMembers } = require("../../controller/group/getMembers");
const { getSubscribers } = require("../../controller/group/getSubscribers");

// Admin-only helper
const adminOnly = (req, res, next) => {
  if (req.user?.role === "admin") return next();
  return res.status(403).json({ success: false, message: "Admin access required" });
};

router.use(authMiddleware, checkActive);

router.get("/", getAllGroups);
router.get("/by-conversation/:conversationId", getGroupByConversation);
router.get("/:id", getGroup);
router.get("/:id/members", getMembers);
router.get("/:id/subscribers", adminOnly, getSubscribers);

router.post("/", adminOnly, createGroup);
router.patch("/:id", adminOnly, updateGroup);
router.delete("/:id", adminOnly, deleteGroup);
router.post("/:id/members", adminOnly, addMembers);

module.exports = router;
