import type { ImageValidationResult } from "../types";

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

export function formatMessageTime(date: string | Date): string {
  return new Date(date).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export function getErrorMessage(
  error: unknown,
  fallback = "Something went wrong"
): string {
  if (typeof error === "object" && error !== null) {
    const errObj = error as {
      response?: { data?: { message?: string; error?: string } };
      message?: string;
    };
    return (
      errObj.response?.data?.message ||
      errObj.response?.data?.error ||
      errObj.message ||
      fallback
    );
  }
  return fallback;
}

export function validateImageFile(
  file: Pick<File, "type" | "size"> | null | undefined
): ImageValidationResult {
  if (!file) {
    return { valid: false, error: null };
  }

  if (!file.type || !file.type.startsWith("image/")) {
    return { valid: false, error: "Please select a valid image file" };
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return { valid: false, error: "Image size must be 5MB or less" };
  }

  return { valid: true, error: null };
}
