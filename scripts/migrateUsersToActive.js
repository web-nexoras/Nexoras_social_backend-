require("dotenv").config();
const mongoose = require("mongoose");
const dbConfig = require("../config/dbConfig");
const User = require("../models/User");

/**
 * Migration script: marks all previously approved or pending users as verified
 * and active so existing users are never locked out after removing admin approval.
 */
async function migrate() {
  await dbConfig();

  const result = await User.updateMany(
    {
      $or: [
        { status: { $in: ["pending", "approved"] } },
        { status: { $exists: false } },
        { isApproved: true },
        { isVerified: false },
      ],
    },
    {
      $set: {
        status: "active",
        isVerified: true,
      },
      $unset: {
        isApproved: "",
      },
    }
  );

  // Ensure any user without an explicit isActive=false is active
  const activeResult = await User.updateMany(
    { isActive: { $ne: false } },
    { $set: { isActive: true } }
  );

  console.log(`Migration complete:`);
  console.log(`- Users marked verified & active: ${result.modifiedCount} (matched ${result.matchedCount})`);
  console.log(`- Users ensured isActive=true: ${activeResult.modifiedCount}`);

  await mongoose.disconnect();
  process.exit(0);
}

migrate().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
