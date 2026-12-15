import path from "path";
import Resume from "../models/Resume.js";
import { generateResumePDF } from "../services/resumeDownload.service.js";

export const downloadResumeController = async (req, res) => {
  try {
    const { id } = req.params;

    // Find resume to get user's name
    const resume = await Resume.findOne({
      _id: id,
      user: req.user.id,
    }).lean();

    if (!resume) {
      return res.status(404).json({
        success: false,
        message: "Resume not found.",
      });
    }

    // Generate PDF
    const filePath = await generateResumePDF(id, req.user.id);

    // Create a clean filename
    const fullName =
      resume.personalInfo?.fullName?.trim() || "Resume";

    const downloadName = `${fullName
      .replace(/\s+/g, "-")
      .replace(/[^a-zA-Z0-9-]/g, "")}-Resume.pdf`;

    return res.download(filePath, downloadName);
  } catch (error) {
    console.error("Resume Download Controller Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to download resume.",
    });
  }
};