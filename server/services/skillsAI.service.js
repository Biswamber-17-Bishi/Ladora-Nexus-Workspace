import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

export const generateSkills = async ({
  jobTitle,
  summary,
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

Job Title:
${jobTitle}

Summary:
${summary}
`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
  });

  return response.text.trim();
};