const mongoose = require("mongoose");
const User = require("../../models/User");
const FriendRequest = require("../../models/FriendRequest");
const Friendship = require("../../models/Friendship");
const Follow = require("../../models/Follow");
const Notification = require("../../models/Notification");
const SavedPost = require("../../models/SavedPost");
const Subscription = require("../../models/Subscription");
const GroupMembership = require("../../models/GroupMembership");
const Conversation = require("../../models/Conversation");
const { safeDel, safeSet } = require("../../helpers/redis");
const { deleteOtp } = require("../../helpers/otpStore");
const { disconnectUserSockets } = require("../../sockets/chatSocket");

const deleteUser = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid user ID" });
    }
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: "You cannot delete your own account" });
    }

    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    const userId = user._id;
    const userEmail = user.email;

    await Promise.all([
      FriendRequest.deleteMany({ $or: [{ sender: userId }, { receiver: userId }] }),
      Friendship.deleteMany({ $or: [{ userA: userId }, { userB: userId }] }),
      Follow.deleteMany({ $or: [{ follower: userId }, { following: userId }] }),
      Notification.deleteMany({ $or: [{ recipient: userId }, { actor: userId }] }),
      SavedPost.deleteMany({ user: userId }),
      Subscription.deleteMany({ user: userId }),
      GroupMembership.deleteMany({ user: userId }),
      Conversation.updateMany({ participants: userId }, { $pull: { participants: userId } }),
      deleteOtp(userEmail),
      safeDel(`authuser:${userId}`, `profile:${userId}`),
      safeSet(`deleteduser:${userId}`, "1", { EX: 1800 }),
    ]);

    // Delete user document so the email can be used to sign up again freely
    await user.deleteOne();

    // Immediately force-disconnect any active socket sessions for this user
    await disconnectUserSockets(userId.toString());

    return res.status(200).json({ success: true, message: "User deleted" });
  } catch (error) {
    console.error("Delete user error:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

module.exports = { deleteUser };
