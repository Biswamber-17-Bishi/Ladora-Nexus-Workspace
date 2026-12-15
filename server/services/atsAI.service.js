import { GoogleGenAI } from "@google/genai";
import { GEMINI_TEXT_MODEL } from "../config/geminiModel.js";
import { languageInstruction } from "../utils/language.js";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

export const analyzeResume = async (resume, language) => {
  const prompt = `
You are an ATS (Applicant Tracking System) expert.

Analyze the following resume and return ONLY valid JSON.

Resume:
${JSON.stringify(resume, null, 2)}

Return JSON in this exact format:

{
  "score": 90,
  "grammar": 9,
  "professionalism": 9,
  "technicalSkills": 8,
  "formatting": 9,
  "strengths": [
    "Strength 1",
    "Strength 2",
    "Strength 3"
  ],
  "missingKeywords": [
    "Keyword1",
    "Keyword2"
  ],
  "suggestions": [
    "Suggestion 1",
    "Suggestion 2",
    "Suggestion 3"
  ]
}

Rules:
- Return JSON only.
- Do not wrap in markdown.
- Score must be between 0 and 100.
- Ratings must be between 1 and 10.

${languageInstruction(language, { json: true })}
`;

  const response = await ai.models.generateContent({
    model: GEMINI_TEXT_MODEL,
    contents: prompt,
  });

  const text = response.text.trim();

  // Remove markdown fences if the model returns them
  const cleaned = text
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();

  return JSON.parse(cleaned);
};