import Image from "../models/Image.js";

/**
 * Aspect Ratio → Width & Height
 */
const getImageSize = (aspectRatio) => {
  switch (aspectRatio) {
    case "16:9":
      return { width: 1280, height: 720 };

    case "9:16":
      return { width: 720, height: 1280 };

    case "4:3":
      return { width: 1024, height: 768 };

    case "1:1":
    default:
      return { width: 1024, height: 1024 };
  }
};

/**
 * Generate Image
 */
export const generateImage = async ({
  userId,
  prompt,
  style = "Realistic",
  aspectRatio = "1:1",
}) => {
  if (!prompt?.trim()) {
    throw new Error("Prompt is required.");
  }

  const enhancedPrompt = `${prompt}, ${style}, ultra realistic, highly detailed, masterpiece, cinematic lighting, sharp focus`;

  const { width, height } = getImageSize(aspectRatio);

  const encodedPrompt = encodeURIComponent(enhancedPrompt);

  // Pollinations only accepts small integer seeds
  const seed = Math.floor(Math.random() * 1000000);

  const imageUrl =
    `https://image.pollinations.ai/prompt/${encodedPrompt}` +
    `?width=${width}` +
    `&height=${height}` +
    `&seed=${seed}` +
    `&model=flux` +
    `&nologo=true`;

  const image = await Image.create({
    user: userId,
    prompt,
    enhancedPrompt,
    style,
    aspectRatio,
    imageUrl,
    provider: "Pollinations",
  });

  return image;
};

/**
 * Get Image History
 */
export const getImageHistory = async (userId) => {
  return await Image.find({ user: userId }).sort({
    createdAt: -1,
  });
};

/**
 * Delete Image
 */
export const deleteImage = async (imageId, userId) => {
  const image = await Image.findOne({
    _id: imageId,
    user: userId,
  });

  if (!image) {
    const error = new Error("Image not found.");
    error.statusCode = 404;
    throw error;
  }

  await image.deleteOne();

  return {
    success: true,
    message: "Image deleted successfully.",
  };
};