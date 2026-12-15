import { GoogleGenAI } from "@google/genai";
import { GEMINI_TEXT_MODEL } from "../config/geminiModel.js";
import { languageInstruction } from "../utils/language.js";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

/**
 * Generate a professional resume summary
 */
export const generateResumeSummary = async ({
  jobTitle,
  experience,
  skills,
  language,
}) => {
  try {
    const prompt = `
You are an expert ATS Resume Writer.

Generate a professional resume summary.

Rules:
- 80–120 words.
- ATS friendly.
- Professional tone.
- No markdown.
- No headings.
- No bullet points.

${languageInstruction(language)}

Job Title:
${jobTitle}

Experience:
${experience}

Skills:
${Array.isArray(skills) ? skills.join(", ") : skills}
`;

    const response = await ai.models.generateContent({
      model: GEMINI_TEXT_MODEL,
      contents: prompt,
    });

    return response.text.trim();
  } catch (error) {
    console.error("Gemini Resume Summary Error:", error);
    throw new Error("Unable to generate resume summary.");
  }
};