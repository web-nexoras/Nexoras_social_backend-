const { validatePayment } = require("../../services/sslPaymentService");
const Subscription = require("../../models/Subscription");
const GroupMembership = require("../../models/GroupMembership");
const Conversation = require("../../models/Conversation");
const Group = require("../../models/Group");

const paymentSuccess = async (req, res) => {
  try {
    const { tran_id, val_id, status } = req.body;
    if (!tran_id) return res.status(400).json({ success: false, message: "Transaction ID is required" });

    const subscription = await Subscription.findOne({ transactionId: tran_id });
    if (!subscription) return res.status(404).json({ success: false, message: "Subscription not found" });

    if (status && status.toUpperCase() !== "VALID") {
      subscription.status = "failed";
      await subscription.save();
      return res.status(400).json({ success: false, message: "Payment not valid" });
    }

    const validation = await validatePayment(val_id);
    if (!validation || (validation.status !== "VALID" && validation.status !== "VALIDATED")) {
      subscription.status = "failed";
      await subscription.save();
      return res.status(400).json({ success: false, message: "Payment validation failed", validation });
    }

    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    subscription.status = "active";
    subscription.valId = val_id;
    subscription.paidAt = new Date();
    subscription.expiresAt = expiresAt;
    await subscription.save();

    try {
      await GroupMembership.create({
        group: subscription.group,
        user: subscription.user,
        role: "member",
        premiumExpiresAt: expiresAt,
      });

      const group = await Group.findById(subscription.group);
      if (group?.conversation) {
        await Conversation.findByIdAndUpdate(group.conversation, {
          $addToSet: { participants: subscription.user },
        });
      }
    } catch (error) {
      if (error.code !== 11000) throw error;
    }

    return res.status(200).json({
      success: true,
      message: "Payment successful. Subscription activated.",
      subscription,
    });
  } catch (error) {
    console.error("Payment success error:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

module.exports = { paymentSuccess };
