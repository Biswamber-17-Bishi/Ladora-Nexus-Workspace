import { getResumePreview } from "../services/resumePreview.service.js";

export const getResumePreviewController = async (req, res) => {
  try {
    const { id } = req.params;

    const preview = await getResumePreview(id, req.user.id);

    return res.status(200).json({
      success: true,
      message: "Resume preview fetched successfully.",
      preview,
    });
  } catch (error) {
    console.error("Resume Preview Controller Error:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch resume preview.",
    });
  }
};