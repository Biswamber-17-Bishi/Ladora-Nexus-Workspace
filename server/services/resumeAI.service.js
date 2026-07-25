import { GoogleGenAI } from "@google/genai";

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

Job Title:
${jobTitle}

Experience:
${experience}

Skills:
${Array.isArray(skills) ? skills.join(", ") : skills}
`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });

    return response.text.trim();
  } catch (error) {
    console.error("Gemini Resume Summary Error:", error);
    throw new Error("Unable to generate resume summary.");
  }
};