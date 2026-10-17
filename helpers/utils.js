const { Readable } = require("stream");
const { cloudinary } = require("../config/Cloudinary.config");

const uploadCloudinary = ({ mimetype, imgBuffer }) => new Promise((resolve, reject) => {
  if (!imgBuffer) return reject(new Error("Image buffer is required"));

  const uploadStream = cloudinary.uploader.upload_stream(
    { resource_type: "image", format: mimetype?.split("/")[1] },
    (error, result) => {
      if (error) return reject(error);
      return resolve(result.secure_url);
    },
  );

  Readable.from(imgBuffer).pipe(uploadStream);
});

const destroyFromCloudinary = async (imageUrl) => {
  if (!imageUrl) return;
  const uploadPath = imageUrl.split("/upload/")[1];
  if (!uploadPath) throw new Error("Invalid Cloudinary image URL");

  const publicId = uploadPath
    .replace(/^v\d+\//, "")
    .replace(/\.[^/.]+$/, "");
  return cloudinary.uploader.destroy(publicId, { resource_type: "image" });
};

module.exports = { uploadCloudinary, destroyFromCloudinary };
