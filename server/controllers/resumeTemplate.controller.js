import { getResumeTemplates } from "../services/resumeTemplate.service.js";

export const getResumeTemplatesController = (req, res) => {
  try {
    const templates = getResumeTemplates();

    return res.status(200).json({
      success: true,
      message: "Resume templates fetched successfully.",
      templates,
    });
  } catch (error) {
    console.error("Resume Template Controller Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch resume templates.",
    });
  }
};