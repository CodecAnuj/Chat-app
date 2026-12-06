export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

export function formatMessageTime(date) {
  return new Date(date).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export function getErrorMessage(error, fallback = "Something went wrong") {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    fallback
  );
}

export function validateImageFile(file) {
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
