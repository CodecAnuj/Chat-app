import { v2 as cloudinary } from "cloudinary";
import { config } from "dotenv";

config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB
const BASE64_IMAGE_REGEX =
  /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

export const isCloudinaryConfigured = () =>
  Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );

export const validateBase64Image = (dataUri) => {
  if (typeof dataUri !== "string" || !BASE64_IMAGE_REGEX.test(dataUri)) {
    const err = new Error(
      "Invalid image format. Only JPEG, PNG, WebP, or GIF images are allowed."
    );
    err.statusCode = 400;
    throw err;
  }

  const base64Payload = dataUri.slice(dataUri.indexOf(",") + 1);
  const padding = base64Payload.endsWith("==")
    ? 2
    : base64Payload.endsWith("=")
    ? 1
    : 0;
  const approxBytes = Math.floor((base64Payload.length * 3) / 4) - padding;

  if (approxBytes > MAX_IMAGE_BYTES) {
    const err = new Error("Image size must be 5MB or less.");
    err.statusCode = 400;
    throw err;
  }
};

export const uploadImageToCloudinary = async (dataUri, folder = "chatty") => {
  validateBase64Image(dataUri);

  if (!isCloudinaryConfigured()) {
    const err = new Error(
      "Image upload service is not configured on the server."
    );
    err.statusCode = 503;
    throw err;
  }

  try {
    const uploadResponse = await cloudinary.uploader.upload(dataUri, {
      folder,
      resource_type: "image",
    });
    return uploadResponse.secure_url;
  } catch (error) {
    const err = new Error(
      error?.message || "Failed to upload image to Cloudinary."
    );
    err.statusCode = 502;
    throw err;
  }
};

export default cloudinary;
