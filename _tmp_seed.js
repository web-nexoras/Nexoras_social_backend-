require("dotenv").config();
const dbConfig = require("./config/dbConfig");
const User = require("./models/User");

(async () => {
  await dbConfig();
  const all = await User.find({}).select("email role isVerified isApproved");
  console.log("USERS:", all.map((u) => ({ e: u.email, r: u.role, v: u.isVerified, a: u.isApproved })));

  const upsert = async (email, fullname, role) => {
    let u = await User.findOne({ email }).select("+password");
    if (!u) u = new User({ email, fullname, role });
    u.fullname = fullname;
    u.role = role;
    u.password = "neo12345";
    u.isVerified = true;
    u.isApproved = true;
    u.isActive = true;
    await u.save();
    return u.email;
  };

  await upsert("neo@gmail.com", "Neo Tester", "user");
  await upsert("neoadmin@gmail.com", "Neo Admin", "admin");
  console.log("created: neo@gmail.com / neoadmin@gmail.com  pass: neo12345");
  process.exit(0);
})().catch((e) => {
  console.error("ERR", e.message);
  process.exit(1);
});
