const Group = require("../../models/Group");
const GroupMembership = require("../../models/GroupMembership");
const Subscription = require("../../models/Subscription");
const { safeGet, safeSet } = require("../../helpers/redis");

const GROUPS_CACHE_KEY = "groups:all:v1";

const getAllGroups = async (req, res) => {
  try {
    let groups = null;
    const cached = await safeGet(GROUPS_CACHE_KEY);
    if (cached) {
      try {
        groups = JSON.parse(cached);
      } catch {
        groups = null;
      }
    }

    if (!groups) {
      groups = await Group.find()
        .populate("createdBy", "fullname email")
        .sort({ createdAt: -1 })
        .lean();
      await safeSet(GROUPS_CACHE_KEY, JSON.stringify(groups), { EX: 120 });
    }

    const userId = req.user._id;
    const isAdmin = req.user.role === "admin";
    const now = new Date();

    const [memberships, activeSubs] = await Promise.all([
      GroupMembership.find({ user: userId }).lean(),
      Subscription.find({
        user: userId,
        status: "active",
        $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
      }).lean(),
    ]);

    const memberMap = new Map(memberships.map((m) => [m.group.toString(), m]));
    const subSet = new Set(activeSubs.map((s) => s.group.toString()));

    const result = groups.map((g) => {
      const gid = g._id.toString();
      const mem = memberMap.get(gid) || null;
      const isPaid = Boolean(g.isPremium) && Number(g.price || 0) > 0;
      const isStaff = mem && ["owner", "moderator", "admin"].includes(mem.role);
      const isMember =
        isAdmin ||
        (!mem?.banned &&
          (isStaff || (isPaid ? Boolean(mem && subSet.has(gid)) : Boolean(mem))));

      return {
        ...g,
        isMember,
        membership: mem,
      };
    });

    return res
      .status(200)
      .json({ success: true, count: result.length, groups: result });
  } catch (error) {
    console.error("Get all groups error:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

module.exports = { getAllGroups, GROUPS_CACHE_KEY };
