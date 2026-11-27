const Group = require("../models/Group");
const GroupMembership = require("../models/GroupMembership");
const Subscription = require("../models/Subscription");

/**
 * Checks whether a user has valid access to a group (including active paid
 * subscription enforcement for premium groups).
 */
async function hasActiveGroupAccess(userId, userRole, group) {
  if (!group) return { allowed: true, membership: null };
  if (userRole === "admin") return { allowed: true, membership: null };

  const membership = await GroupMembership.findOne({
    group: group._id,
    user: userId,
  }).lean();

  if (membership?.banned) {
    return {
      allowed: false,
      status: 403,
      code: "GROUP_BANNED",
      message: "You are banned from this group.",
      membership,
    };
  }

  const isStaff = membership && ["owner", "moderator", "admin"].includes(membership.role);
  if (isStaff) {
    return { allowed: true, membership };
  }

  const isPaidGroup = Boolean(group.isPremium) && Number(group.price || 0) > 0;
  if (!isPaidGroup) {
    return { allowed: true, membership };
  }

  // Premium group: require a valid, non-expired active subscription.
  const now = new Date();
  const activeSub = await Subscription.findOne({
    group: group._id,
    user: userId,
    status: "active",
    $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
  }).lean();

  if (!activeSub || !membership) {
    return {
      allowed: false,
      status: 403,
      code: "PREMIUM_REQUIRED",
      message: "An active subscription is required to access this premium group.",
      membership,
    };
  }

  return { allowed: true, membership, subscription: activeSub };
}

/**
 * Checks whether a user can read/send messages in a conversation, enforcing
 * premium group subscriptions on the server.
 */
async function checkConversationGroupAccess(userId, userRole, conversationId) {
  const group = await Group.findOne({ conversation: conversationId }).lean();
  if (!group) return { allowed: true, group: null, membership: null };

  const access = await hasActiveGroupAccess(userId, userRole, group);
  return { ...access, group };
}

module.exports = { hasActiveGroupAccess, checkConversationGroupAccess };
