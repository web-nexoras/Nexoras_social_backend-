const Post = require("../../models/Post");
const Friendship = require("../../models/Friendship");
const Follow = require("../../models/Follow");

const getFeed = async (req, res) => {
  try {
    const userId = req.user._id;
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 20, 1), 50);

    const friendships = await Friendship.find({ $or: [{ userA: userId }, { userB: userId }] });
    const friendIds = friendships.map((f) =>
      f.userA.toString() === userId.toString() ? f.userB : f.userA,
    );
    const follows = await Follow.find({ follower: userId }).select("following");
    const followedIds = follows.map((f) => f.following);

    const authorIds = [...new Set([userId.toString(), ...friendIds.map(String), ...followedIds.map(String)])];

    const filter = {
      author: { $in: authorIds },
      $or: [
        { visibility: "public" },
        { author: userId },
        { author: { $in: friendIds }, visibility: "friends" },
      ],
    };
    if (req.query.cursor) {
      filter.createdAt = { $lt: new Date(req.query.cursor) };
    }

    const posts = await Post.find(filter)
      .populate("author", "fullname avatar role")
      .sort({ createdAt: -1 })
      .limit(limit + 1);

    const hasMore = posts.length > limit;
    const items = hasMore ? posts.slice(0, limit) : posts;
    const nextCursor = hasMore ? items[items.length - 1].createdAt.toISOString() : null;

    return res.status(200).json({ success: true, posts: items, nextCursor, hasMore });
  } catch (error) {
    console.error("Get feed error:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

module.exports = { getFeed };