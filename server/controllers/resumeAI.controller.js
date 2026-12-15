import { generateResumeSummary } from "../services/resumeAI.service.js";

/**
 * Generate AI Resume Summary
 * POST /api/resume/ai-summary
 */
export const generateResumeSummaryController = async (req, res) => {
  try {
    const { jobTitle, experience, skills, language } = req.body;

    if (!jobTitle) {
      return res.status(400).json({
        success: false,
        message: "Job title is required.",
      });
    }

    const summary = await generateResumeSummary({
      jobTitle,
      experience,
      skills,
      language,
    });

    return res.status(200).json({
      success: true,
      message: "Resume summary generated successfully.",
      summary,
    });
  } catch (error) {
    console.error("Resume AI Controller Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to generate resume summary.",
    });
  }
};