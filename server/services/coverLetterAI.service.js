import { GoogleGenAI } from "@google/genai";
import { GEMINI_TEXT_MODEL } from "../config/geminiModel.js";
import { languageInstruction } from "../utils/language.js";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

export const generateCoverLetter = async ({
  company,
  jobTitle,
  jobDescription,
  resume,
  language,
}) => {
  const prompt = `
You are a professional HR recruiter and resume writer.

Write a professional cover letter using the information below.

Company:
${company}

Job Title:
${jobTitle}

Job Description:
${jobDescription}

Candidate Resume:
${JSON.stringify(resume, null, 2)}

Rules:
- Professional tone.
- Around 300–500 words.
- Mention candidate's relevant skills and experience.
- Tailor it for the company and job.
- Do not use markdown.
- Return only the cover letter text.

${languageInstruction(language)}
`;

  const response = await ai.models.generateContent({
    model: GEMINI_TEXT_MODEL,
    contents: prompt,
  });

  return response.text.trim();
};