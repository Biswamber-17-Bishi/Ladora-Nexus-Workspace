import { generateSkills } from "../services/skillsAI.service.js";

export const generateSkillsController = async (req, res) => {
  try {
    const { jobTitle, summary, language } = req.body;

    const skills = await generateSkills({
      jobTitle,
      summary,
      language,
    });

    res.json({
      success: true,
      skills,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Failed to generate skills.",
    });
  }
};