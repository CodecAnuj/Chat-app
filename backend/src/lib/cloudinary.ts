import { v2 as cloudinary } from "cloudinary";
import { config } from "dotenv";
import type { HttpError } from "../types/index.js";

config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB
const BASE64_IMAGE_REGEX =
  /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

const createHttpError = (message: string, statusCode: number): HttpError => {
  const err: HttpError = new Error(message);
  err.statusCode = statusCode;
  return err;
};

export const isCloudinaryConfigured = (): boolean =>
  Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );

export const validateBase64Image = (dataUri: unknown): void => {
  if (typeof dataUri !== "string" || !BASE64_IMAGE_REGEX.test(dataUri)) {
    throw createHttpError(
      "Invalid image format. Only JPEG, PNG, WebP, or GIF images are allowed.",
      400
    );
  }

  const base64Payload = dataUri.slice(dataUri.indexOf(",") + 1);
  const padding = base64Payload.endsWith("==")
    ? 2
    : base64Payload.endsWith("=")
    ? 1
    : 0;
  const approxBytes = Math.floor((base64Payload.length * 3) / 4) - padding;

  if (approxBytes > MAX_IMAGE_BYTES) {
    throw createHttpError("Image size must be 5MB or less.", 400);
  }
};

export const uploadImageToCloudinary = async (
  dataUri: unknown,
  folder = "chatty"
): Promise<string> => {
  validateBase64Image(dataUri);

  if (!isCloudinaryConfigured()) {
    throw createHttpError(
      "Image upload service is not configured on the server.",
      503
    );
  }

  try {
    const uploadResponse = await cloudinary.uploader.upload(dataUri as string, {
      folder,
      resource_type: "image",
    });
    return uploadResponse.secure_url;
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to upload image to Cloudinary.";
    throw createHttpError(message, 502);
  }
};

export default cloudinary;
