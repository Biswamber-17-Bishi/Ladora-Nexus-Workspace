const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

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
  const response = await fetch(`${API_BASE_URL}/image/generate`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify({
      prompt,
      style,
      aspectRatio,
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to generate image.");
  }

  return data;
};

/**
 * Get Image History
 */
export const getHistory = async () => {
  const response = await fetch(`${API_BASE_URL}/image/history`, {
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
  const response = await fetch(`${API_BASE_URL}/image/${id}`, {
    method: "DELETE",
    headers: getHeaders(),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to delete image.");
  }

  return data;
};