const Conversation = require("../../models/Conversation");
const Message = require("../../models/Message");

const getConversations = async (req, res) => {
  try {
    const userId = req.user._id;
    const conversations = await Conversation.find({ participants: userId })
      .populate("participants", "fullname email avatar role")
      .sort({ lastMessageAt: -1 });

    const result = await Promise.all(
      conversations.map(async (conv) => {
        const lastMessage = await Message.findOne({ conversation: conv._id })
          .sort({ createdAt: -1 })
          .populate("sender", "fullname avatar");
        return { ...conv.toObject(), lastMessage };
      })
    );

    return res.status(200).json({ success: true, count: result.length, conversations: result });
  } catch (error) {
    console.error("Get conversations error:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

module.exports = { getConversations };
