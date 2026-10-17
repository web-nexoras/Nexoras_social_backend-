const Subscription = require("../../models/Subscription");

const mySubscriptions = async (req, res) => {
  try {
    const subscriptions = await Subscription.find({ user: req.user._id })
      .populate("group", "name description image price currency")
      .sort({ createdAt: -1 });

    return res.status(200).json({ success: true, count: subscriptions.length, subscriptions });
  } catch (error) {
    console.error("My subscriptions error:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

module.exports = { mySubscriptions };
