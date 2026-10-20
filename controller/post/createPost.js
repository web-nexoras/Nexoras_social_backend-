const Post = require("../../models/Post");
const { uploadCloudinary } = require("../../helpers/utils");

const createPost = async (req, res) => {
  try {
    const text = String(req.body.text || "").trim();
    const files = req.files || (req.file ? [req.file] : []);

    const sharedPostId = req.body.sharedPostId;
    if (!text && !files.length && !sharedPostId) {
      return res.status(400).json({ success: false, message: "Text or image is required" });
    }

    const hashtags = (text.match(/#(\w+)/g) || []).map((h) => h.slice(1).toLowerCase());
    // mentions resolved loosely by username not implemented; store raw not needed

    const attachments = [];
    for (const f of files) {
      const url = await uploadCloudinary({ mimetype: f.mimetype, imgBuffer: f.buffer });
      attachments.push(url);
    }

    const post = await Post.create({
      author: req.user._id,
      text,
      attachments,
      hashtags: [...new Set(hashtags)],
      visibility: req.body.visibility === "friends" ? "friends" : "public",
      sharedPost: sharedPostId || null,
    });

    const populated = await post.populate("author", "fullname avatar role");
    return res.status(201).json({ success: true, post: populated });
  } catch (error) {
    console.error("Create post error:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

module.exports = { createPost };