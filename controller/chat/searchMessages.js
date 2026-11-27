const mongoose = require("mongoose");
const Conversation = require("../../models/Conversation");
const Message = require("../../models/Message");
const { checkConversationGroupAccess } = require("../../helpers/groupAccess");

const searchMessages = async (req, res) => {
  try {
    const conversationId = req.params.id;
    const q = String(req.query.q || "").trim();
    if (!mongoose.isValidObjectId(conversationId)) return res.status(400).json({ success: false, message: "Invalid conversation ID" });

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) return res.status(404).json({ success: false, message: "Conversation not found" });
    const isParticipant = conversation.participants.map((p) => p.toString()).includes(req.user._id.toString());
    if (!isParticipant && req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Not allowed" });
    }
    const access = await checkConversationGroupAccess(req.user._id, req.user.role, conversationId);
    if (!access.allowed) {
      return res.status(access.status || 403).json({
        success: false,
        code: access.code || "PREMIUM_REQUIRED",
        message: access.message,
      });
    }
    if (!q) return res.status(200).json({ success: true, messages: [] });
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const messages = await Message.find({
      conversation: conversationId,
      text: { $regex: escaped, $options: "i" },
    })
      .populate("sender", "fullname avatar")
      .sort({ createdAt: -1 })
      .limit(50);
    return res.status(200).json({ success: true, messages });
  } catch (error) {
    console.error("Search messages error:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

module.exports = { searchMessages };