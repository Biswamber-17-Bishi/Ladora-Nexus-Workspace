import { generateCoverLetter } from "../services/coverLetterAI.service.js";

export const generateCoverLetterController = async (req, res) => {
  try {
    const {
      company,
      jobTitle,
      jobDescription,
      resume,
      language,
    } = req.body;

    if (!company || !jobTitle || !resume) {
      return res.status(400).json({
        success: false,
        message:
          "Company, Job Title, and Resume data are required.",
      });
    }

    const coverLetter = await generateCoverLetter({
      company,
      jobTitle,
      jobDescription,
      resume,
      language,
    });

    return res.status(200).json({
      success: true,
      coverLetter,
    });
  } catch (error) {
    console.error("Cover Letter Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to generate cover letter.",
      error: error.message,
    });
  }
};