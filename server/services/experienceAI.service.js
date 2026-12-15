import { GoogleGenAI } from "@google/genai";
import { GEMINI_TEXT_MODEL } from "../config/geminiModel.js";
import { languageInstruction } from "../utils/language.js";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

export const generateExperience = async ({
  company,
  role,
  duration,
  language,
}) => {
  try {
    const prompt = `
You are an expert ATS Resume Writer.

Generate 5 professional resume bullet points.

Rules:
- ATS friendly
- Action-oriented
- Professional
- No markdown
- Each bullet starts with •
- Maximum 5 bullets

${languageInstruction(language)}

Company:
${company}

Role:
${role}

Duration:
${duration}
`;

    const response = await ai.models.generateContent({
      model: GEMINI_TEXT_MODEL,
      contents: prompt,
    });

    return response.text.trim();
  } catch (error) {
    console.error(error);
    throw new Error("Unable to generate experience.");
  }
};