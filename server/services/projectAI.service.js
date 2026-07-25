import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

export const generateProjectDescription = async ({
  title,
  technologies,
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

Project Title:
${title}

Technologies:
${technologies}
`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
  });

  return response.text.trim();
};