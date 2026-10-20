const { uploadCloudinary } = require("../../helpers/utils");

const uploadMedia = async (req, res) => {
  try {
    const file = req.file;
    if (!file) return res.status(400).json({ success: false, message: "File is required" });
    const url = await uploadCloudinary({ mimetype: file.mimetype, imgBuffer: file.buffer });
    const type = file.mimetype.startsWith("audio") ? "voice" : file.mimetype.startsWith("video") ? "video" : file.mimetype.startsWith("image") ? "image" : "file";
    return res.status(200).json({ success: true, url, type });
  } catch (error) {
    console.error("Upload media error:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

module.exports = { uploadMedia };