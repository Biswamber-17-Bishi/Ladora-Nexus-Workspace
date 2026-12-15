import {
  generateImage,
  editImage,
  getImageHistory,
  deleteImage,
} from "../services/image.service.js";

/**
 * Generate Image
 * POST /api/image/generate
 */
export const generate = async (req, res) => {
  try {
    const { prompt, style, aspectRatio, language } = req.body;

    const image = await generateImage({
      userId: req.user._id,
      prompt,
      style,
      aspectRatio,
      language,
    });

    return res.status(201).json({
      success: true,
      message: "Image generated successfully.",
      image,
    });
  } catch (error) {
    console.error("Generate Image Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to generate image.",
    });
  }
};

/**
 * Image-to-Image (edit a reference image)
 * POST /api/image/edit   (multipart: image, prompt, style, aspectRatio)
 */
export const edit = async (req, res) => {
  try {
    const { prompt, style, aspectRatio, language } = req.body;

    const image = await editImage({
      userId: req.user._id,
      prompt,
      style,
      aspectRatio,
      file: req.file,
      language,
    });

    return res.status(201).json({
      success: true,
      message: "Image created from reference successfully.",
      image,
    });
  } catch (error) {
    console.error("Edit Image Error:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to edit image.",
    });
  }
};

/**
 * Get Image History
 * GET /api/image/history
 */
export const history = async (req, res) => {
  try {
    const images = await getImageHistory(req.user._id);

    return res.status(200).json({
      success: true,
      images,
    });
  } catch (error) {
    console.error("History Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch image history.",
    });
  }
};

/**
 * Delete Image
 * DELETE /api/image/:id
 */
export const remove = async (req, res) => {
  try {
    await deleteImage(req.params.id, req.user._id);

    return res.status(200).json({
      success: true,
      message: "Image deleted successfully.",
    });
  } catch (error) {
    console.error("Delete Image Error:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to delete image.",
    });
  }
};