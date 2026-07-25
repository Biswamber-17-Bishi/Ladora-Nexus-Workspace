import { generateSkills } from "../services/skillsAI.service.js";

export const generateSkillsController = async (req, res) => {
  try {
    const { jobTitle, summary } = req.body;

    const skills = await generateSkills({
      jobTitle,
      summary,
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