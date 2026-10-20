const Reaction = require("../../models/Reaction");
const Post = require("../../models/Post");
const Comment = require("../../models/Comment");
const mongoose = require("mongoose");

const toggleReaction = async (req, res) => {
  try {
    const { type } = req.body;
    const targetType = req.params.targetType; // 'post' or 'comment'
    const targetId = req.params.targetId;
    if (!["post", "comment"].includes(targetType)) return res.status(400).json({ success: false, message: "Invalid target type" });
    if (!mongoose.isValidObjectId(targetId)) return res.status(400).json({ success: false, message: "Invalid target ID" });

    const Model = targetType === "post" ? Post : Comment;
    const target = await Model.findById(targetId);
    if (!target) return res.status(404).json({ success: false, message: "Target not found" });

    const existing = await Reaction.findOne({ user: req.user._id, targetType, targetId });
    if (existing) {
      if (type && type !== existing.type) {
        existing.type = type;
        await existing.save();
        return res.status(200).json({ success: true, action: "updated", type: existing.type });
      }
      await existing.deleteOne();
      await Model.findByIdAndUpdate(targetId, { $inc: { likesCount: -1 } });
      return res.status(200).json({ success: true, action: "removed" });
    }

    await Reaction.create({ user: req.user._id, targetType, targetId, type: type || "like" });
    await Model.findByIdAndUpdate(targetId, { $inc: { likesCount: 1 } });
    return res.status(200).json({ success: true, action: "added", type: type || "like" });
  } catch (error) {
    if (error.code === 11000) return res.status(200).json({ success: true, action: "already" });
    console.error("Toggle reaction error:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

module.exports = { toggleReaction };