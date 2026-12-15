import { GoogleGenAI } from "@google/genai";
import { GEMINI_TEXT_MODEL } from "../config/geminiModel.js";
import { languageInstruction } from "../utils/language.js";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

/**
 * Generate an AI email
 */
export const generateEmail = async ({
  recipient,
  purpose,
  context,
  tone,
  language,
}) => {
  try {
    const prompt = `
You are an expert professional email writer.

Write a complete, polished email based on the information below.

Recipient:
${recipient || "Not specified"}

Purpose:
${purpose}

Additional Context:
${context || "No additional context provided"}

Tone:
${tone || "Professional"}

${languageInstruction(language)}

Requirements:
- Generate a suitable email subject.
- Write a clear and natural email body.
- Match the requested tone.
- Keep the email concise but complete.
- Use professional formatting.
- Do not use markdown.
- Do not use bullet points unless genuinely necessary.
- Do not invent names, companies, dates, or facts not provided by the user.
- Do not include explanations before or after the email.
- Keep the "SUBJECT:" and "BODY:" labels exactly as written in English.

Return the response exactly in this format:

SUBJECT: <subject>

BODY:
<email body>
`;

    const response = await ai.models.generateContent({
      model: GEMINI_TEXT_MODEL,
      contents: prompt,
    });

    const text = response.text?.trim();

    if (!text) {
      throw new Error("AI returned an empty response.");
    }

    return text;
  } catch (error) {
    console.error("Gemini Email Generation Error:", error);

    throw new Error("Unable to generate email.");
  }
};