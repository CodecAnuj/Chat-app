import { v2 as cloudinary } from "cloudinary";
import { config } from "dotenv";
import type { HttpError } from "../types/index.js";

config();

interface CloudinaryCredentials {
  cloud_name: string;
  api_key: string;
  api_secret: string;
}

interface CloudinaryErrorLike {
  message?: unknown;
  name?: unknown;
  http_code?: unknown;
  error?: {
    message?: unknown;
    name?: unknown;
    http_code?: unknown;
  };
}

const getCloudinaryCredentials = (): CloudinaryCredentials => ({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME?.trim() || "",
  api_key: process.env.CLOUDINARY_API_KEY?.trim() || "",
  api_secret: process.env.CLOUDINARY_API_SECRET?.trim() || "",
});

const applyCloudinaryConfig = (): CloudinaryCredentials => {
  const credentials = getCloudinaryCredentials();
  cloudinary.config(credentials);
  return credentials;
};

applyCloudinaryConfig();

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB
const BASE64_IMAGE_REGEX =
  /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

const createHttpError = (message: string, statusCode: number): HttpError => {
  const err: HttpError = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const extractCloudinaryErrorDetails = (
  error: unknown
): { message: string; httpCode?: number; name?: string } => {
  if (error instanceof Error) {
    const errWithCode = error as Error & { http_code?: unknown };
    return {
      message: error.message || "Unknown Cloudinary error",
      name: error.name,
      httpCode:
        typeof errWithCode.http_code === "number"
          ? errWithCode.http_code
          : undefined,
    };
  }

  if (typeof error === "object" && error !== null) {
    const errObj = error as CloudinaryErrorLike;
    const rawMessage =
      typeof errObj.error?.message === "string"
        ? errObj.error.message
        : typeof errObj.message === "string"
        ? errObj.message
        : "Unknown Cloudinary error";
    const rawHttpCode =
      typeof errObj.http_code === "number"
        ? errObj.http_code
        : typeof errObj.error?.http_code === "number"
        ? errObj.error.http_code
        : undefined;
    const rawName =
      typeof errObj.name === "string"
        ? errObj.name
        : typeof errObj.error?.name === "string"
        ? errObj.error.name
        : undefined;

    return {
      message: rawMessage,
      httpCode: rawHttpCode,
      name: rawName,
    };
  }

  return {
    message: typeof error === "string" ? error : "Unknown Cloudinary error",
  };
};

export const isCloudinaryConfigured = (): boolean => {
  const { cloud_name, api_key, api_secret } = getCloudinaryCredentials();
  return Boolean(cloud_name && api_key && api_secret);
};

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

  const credentials = applyCloudinaryConfig();
  if (
    !credentials.cloud_name ||
    !credentials.api_key ||
    !credentials.api_secret
  ) {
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
    const details = extractCloudinaryErrorDetails(error);
    console.error("Cloudinary upload failed:", {
      folder,
      cloudName: credentials.cloud_name,
      httpCode: details.httpCode,
      name: details.name,
      message: details.message,
    });

    if (details.httpCode === 401 || details.httpCode === 403) {
      throw createHttpError(
        "Image upload service authentication failed. Please verify server Cloudinary credentials.",
        502
      );
    }

    if (details.httpCode && details.httpCode >= 400 && details.httpCode < 500) {
      throw createHttpError(details.message, 400);
    }

    throw createHttpError(
      "Failed to upload image to Cloudinary. Please try again.",
      502
    );
  }
};

export default cloudinary;
