const mongoose = require("mongoose");
const User = require("../../models/User");

const getUserById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid user ID" });
    }

    const user = await User.findById(req.params.id).select("-password");
    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    return res.status(200).json({ success: true, user });
  } catch (error) {
    console.error("Get user by id error:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

module.exports = { getUserById };
