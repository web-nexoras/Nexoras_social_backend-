const crypto = require("crypto");
const jwt = require("jsonwebtoken");
// --------email regex
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// --------- Generate a random 4-digit OTP
const generateOTP = () => crypto.randomInt(100000, 1000000).toString();
const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

//-------Access Token Generate
const generateAccessToken = (user) => {
  return jwt.sign(
    {
      sub: user._id.toString(),
      email: user.email,
      role: user.role,
    },
    process.env.JWT_SEC,
    { expiresIn: process.env.ACCESS_TOKEN_TTL || "15m" },
  );
};

// ---------refresh token generate
const generateRefreshToken = (user) => {
  return jwt.sign(
    {
      sub: user._id.toString(),
      email: user.email,
      role: user.role,
    },
    process.env.JWT_REFRESH_SEC || process.env.JWT_SEC,
    { expiresIn: process.env.REFRESH_TOKEN_TTL || "15d" },
  );
};

// -----------upload cloudinary
const uploadCloudinary = async ({mimetype, imgBuffer}) => {
  const dataUrl = `data:${mimetype};base64,${imgBuffer.toString("base64")}`;

  const res = await cloudinary.uploader.upload(dataUrl);

  return res.secure_url;
};

// -----------destroy from cloudinary
const destroyFromCloudinary = (url) => {
  const publicId = url.split("/").pop().split(".").shift();

  cloudinary.uploader.destroy(publicId, (error, result) => {
    if (error) {
      console.log("Destroy From Cloudinary:", error);
    }
  });
};


module.exports = {
  isValidEmail,
  generateOTP,
  generateAccessToken,
  generateRefreshToken,
  hashToken,
  uploadCloudinary,
  destroyFromCloudinary
};
