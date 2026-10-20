const mongoose = require("mongoose");
const Conversation = require("../../models/Conversation");
const Message = require("../../models/Message");
const { getIO } = require("../../sockets/chatSocket");
const { createNotification } = require("../../helpers/notification");

const sendMessage = async (req, res) => {
  try {
    const userId = req.user._id;
    const conversationId = req.params.id;
    const { text, attachments } = req.body;

    if (!mongoose.isValidObjectId(conversationId)) {
      return res.status(400).json({ success: false, message: "Invalid conversation ID" });
    }
    if (!text && (!attachments || !attachments.length)) {
      return res.status(400).json({ success: false, message: "Message text or attachment is required" });
    }

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) return res.status(404).json({ success: false, message: "Conversation not found" });
    const isParticipant = conversation.participants.map((p) => p.toString()).includes(userId.toString());
    // Participants only — admin may post for moderation
    if (!isParticipant && req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Not allowed" });
    }

    const message = await Message.create({
      conversation: conversationId,
      sender: userId,
      text: text ? String(text).trim() : "",
      attachments: attachments || [],
    });

    conversation.lastMessageAt = new Date();
    await conversation.save();

    const populated = await message.populate("sender", "fullname avatar");

    for (const p of conversation.participants) {
      const pid = p.toString();
      if (pid !== userId.toString()) {
        await createNotification({
          recipient: pid,
          sender: userId,
          type: "message",
          title: "New message",
          body: `${req.user.fullname}: ${String(text || "").slice(0, 80)}`,
          data: { conversationId: conversation._id },
        });
      }
    }

    const io = getIO();
    if (io) {
      io.to(`conversation:${conversationId}`).emit("message:new", populated);
    }

    return res.status(201).json({ success: true, message: populated });
  } catch (error) {
    console.error("Send message error:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

module.exports = { sendMessage };
