import { generateExperience } from "../services/experienceAI.service.js";

export const generateExperienceController = async (req, res) => {
  try {
    const { company, role, duration, language } = req.body;

    if (!role) {
      return res.status(400).json({
        success: false,
        message: "Role is required.",
      });
    }

    const experience = await generateExperience({
      company,
      role,
      duration,
      language,
    });

    res.json({
      success: true,
      experience,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};