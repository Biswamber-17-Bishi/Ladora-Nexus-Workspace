import BASE_URL from "./api";
import { getOutputLanguage } from "../lib/outputLanguage";

// Origin of the backend (BASE_URL without the trailing /api)
const SERVER_ORIGIN = BASE_URL.replace(/\/api\/?$/, "");

/**
 * Resolve an image source for rendering/downloading.
 * - Absolute URLs (e.g. image.pollinations.ai) pass through unchanged.
 * - Server-stored paths (e.g. /uploads/images/...) are prefixed with the
 *   backend origin so they work on any client host/port.
 */
export const resolveImageSrc = (url) => {
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  return `${SERVER_ORIGIN}${url.startsWith("/") ? "" : "/"}${url}`;
};

/**
 * Get JWT Token
 */
const getToken = () => localStorage.getItem("token");

/**
 * Common Headers
 */
const getHeaders = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${getToken()}`,
});

/**
 * Generate Image
 */
export const generateImage = async ({
  prompt,
  style,
  aspectRatio,
}) => {
  const response = await fetch(`${BASE_URL}/image/generate`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify({
      prompt,
      style,
      aspectRatio,
      language: getOutputLanguage(),
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to generate image.");
  }

  return data;
};

/**
 * Image-to-Image (edit a reference image)
 * multipart/form-data — field name: image
 */
export const editImage = async ({
  prompt,
  style,
  aspectRatio,
  imageFile,
}) => {
  const formData = new FormData();
  formData.append("prompt", prompt);
  formData.append("style", style);
  formData.append("aspectRatio", aspectRatio);
  formData.append("language", getOutputLanguage());
  formData.append("image", imageFile);

  const response = await fetch(`${BASE_URL}/image/edit`, {
    method: "POST",
    // NOTE: do NOT set Content-Type manually — the browser must add
    // the multipart boundary for FormData.
    headers: { Authorization: `Bearer ${getToken()}` },
    body: formData,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to edit image.");
  }

  return data;
};

/**
 * Get Image History
 */
export const getHistory = async () => {
  const response = await fetch(`${BASE_URL}/image/history`, {
    headers: getHeaders(),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to fetch image history.");
  }

  return data;
};

/**
 * Delete Image
 */
export const deleteImage = async (id) => {
  const response = await fetch(`${BASE_URL}/image/${id}`, {
    method: "DELETE",
    headers: getHeaders(),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to delete image.");
  }

  return data;
};