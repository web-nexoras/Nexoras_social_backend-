const express = require("express");
const router = express.Router();
const { authMiddleware } = require("../../middlewre/authMiddleware");
const { checkActive } = require("../../middlewre/checkActive");

const { getConversations } = require("../../controller/chat/getConversations");
const { createOrGetDirectConversation } = require("../../controller/chat/createOrGetDirectConversation");
const { getMessages } = require("../../controller/chat/getMessages");
const { sendMessage } = require("../../controller/chat/sendMessage");
const { deleteMessage } = require("../../controller/chat/deleteMessage");
const { updateMessage } = require("../../controller/chat/updateMessage");
const { deleteConversation } = require("../../controller/chat/deleteConversation");
const { markConversationRead } = require("../../controller/chat/markRead");

router.use(authMiddleware, checkActive);

router.get("/conversations", getConversations);
router.post("/conversations/direct/:userId", createOrGetDirectConversation);
router.get("/conversations/:id/messages", getMessages);
router.post("/conversations/:id/messages", sendMessage);
router.post("/conversations/:id/read", markConversationRead);
router.delete("/conversations/:id", deleteConversation);
router.put("/messages/:id", updateMessage);
router.delete("/messages/:id", deleteMessage);

module.exports = router;
