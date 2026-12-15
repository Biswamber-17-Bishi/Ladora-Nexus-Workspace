import { GoogleGenAI } from "@google/genai";
import { GEMINI_TEXT_MODEL } from "../config/geminiModel.js";
import { languageInstruction } from "../utils/language.js";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

export const generateProjectDescription = async ({
  title,
  technologies,
  language,
}) => {
  const prompt = `
You are an expert ATS Resume Writer.

Generate 4-6 professional resume bullet points describing a software project.

Rules:
- ATS friendly
- Action-oriented
- Each bullet starts with •
- No markdown
- Mention the technologies naturally
- Keep it concise

${languageInstruction(language)}

Project Title:
${title}

Technologies:
${technologies}
`;

  const response = await ai.models.generateContent({
    model: GEMINI_TEXT_MODEL,
    contents: prompt,
  });

  return response.text.trim();
};