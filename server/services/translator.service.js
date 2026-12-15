import { askGemini } from "./gemini.service.js";

export const translateText = async (
  text,
  sourceLanguage = "auto",
  targetLanguage = "English"
) => {
  const prompt = `
You are a professional translator.

Translate the following text.

Rules:
- Source Language: ${sourceLanguage}
- Target Language: ${targetLanguage}
- Preserve the original meaning.
- Do not explain the translation.
- Return ONLY the translated text.

Text:
${text}
`;

  const translation = await askGemini(prompt);

  return translation.trim();
};