import { analyzeResume } from "../services/atsAI.service.js";

export const analyzeResumeController = async (req, res) => {
  try {
    const resume = req.body;

    if (!resume) {
      return res.status(400).json({
        success: false,
        message: "Resume data is required.",
      });
    }

    const analysis = await analyzeResume(resume);

    res.status(200).json({
      success: true,
      analysis,
    });
  } catch (error) {
    console.error("ATS Analysis Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to analyze resume.",
      error: error.message,
    });
  }
};