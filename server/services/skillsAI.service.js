import { GoogleGenAI } from "@google/genai";
import { GEMINI_TEXT_MODEL } from "../config/geminiModel.js";
import { languageInstruction } from "../utils/language.js";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

export const generateSkills = async ({
  jobTitle,
  summary,
  language,
}) => {
  const prompt = `
You are an ATS Resume Expert.

Generate the top 15 technical and professional skills.

Rules:
- Return ONLY a comma-separated list.
- No numbering.
- No explanation.
- No markdown.
- Skills must be ATS-friendly.

${languageInstruction(language)}

Job Title:
${jobTitle}

Summary:
${summary}
`;

  const response = await ai.models.generateContent({
    model: GEMINI_TEXT_MODEL,
    contents: prompt,
  });

  return response.text.trim();
};