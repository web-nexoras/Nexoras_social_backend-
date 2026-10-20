const Comment = require("../../models/Comment");
const Post = require("../../models/Post");
const mongoose = require("mongoose");

const addComment = async (req, res) => {
  try {
    const { postId } = req.params;
    const { text, parentId } = req.body;
    if (!mongoose.isValidObjectId(postId)) return res.status(400).json({ success: false, message: "Invalid post ID" });
    const post = await Post.findById(postId);
    if (!post) return res.status(404).json({ success: false, message: "Post not found" });
    if (!text || !String(text).trim()) return res.status(400).json({ success: false, message: "Comment text is required" });

    let parent = null;
    if (parentId) {
      if (!mongoose.isValidObjectId(parentId)) return res.status(400).json({ success: false, message: "Invalid parent ID" });
      parent = await Comment.findById(parentId);
      if (!parent || parent.post.toString() !== postId) return res.status(404).json({ success: false, message: "Parent comment not found" });
    }

    const comment = await Comment.create({
      post: postId,
      parent: parentId || null,
      author: req.user._id,
      text: String(text).trim(),
    });

    await Post.findByIdAndUpdate(postId, { $inc: { commentsCount: 1 } });
    if (parent) await Comment.findByIdAndUpdate(parentId, { $inc: { repliesCount: 1 } });

    const populated = await comment.populate("author", "fullname avatar role");
    return res.status(201).json({ success: true, comment: populated });
  } catch (error) {
    console.error("Add comment error:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

module.exports = { addComment };