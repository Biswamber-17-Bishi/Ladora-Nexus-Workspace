import { generateProjectDescription } from "../services/projectAI.service.js";

export const generateProjectController = async (req, res) => {
  try {
    const { title, technologies, language } = req.body;

    if (!title) {
      return res.status(400).json({
        success: false,
        message: "Project title is required.",
      });
    }

    const description = await generateProjectDescription({
      title,
      technologies,
      language,
    });

    res.json({
      success: true,
      description,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Failed to generate project description.",
    });
  }
};