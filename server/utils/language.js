/**
 * Output-language helpers shared by every AI service.
 *
 * The client sends a short code ("hi", "fr", …). Services resolve it to the
 * English language name used inside Gemini prompts and append a consistent
 * instruction, so a user's language choice applies to every module.
 */
export const LANGUAGES = [
  { code: "en", name: "English", native: "English" },
  { code: "hi", name: "Hindi", native: "हिन्दी" },
  { code: "or", name: "Odia", native: "ଓଡ଼ିଆ" },
  { code: "bn", name: "Bengali", native: "বাংলা" },
  { code: "ta", name: "Tamil", native: "தமிழ்" },
  { code: "te", name: "Telugu", native: "తెలుగు" },
  { code: "kn", name: "Kannada", native: "ಕನ್ನಡ" },
  { code: "ml", name: "Malayalam", native: "മലയാളം" },
  { code: "pa", name: "Punjabi", native: "ਪੰਜਾਬੀ" },
  { code: "gu", name: "Gujarati", native: "ગુજરાતી" },
  { code: "mr", name: "Marathi", native: "मराठी" },
  { code: "ur", name: "Urdu", native: "اردو" },
  { code: "fr", name: "French", native: "Français" },
  { code: "de", name: "German", native: "Deutsch" },
  { code: "es", name: "Spanish", native: "Español" },
  { code: "it", name: "Italian", native: "Italiano" },
  { code: "pt", name: "Portuguese", native: "Português" },
  { code: "ja", name: "Japanese", native: "日本語" },
  { code: "ko", name: "Korean", native: "한국어" },
  { code: "zh", name: "Chinese", native: "中文" },
  { code: "ru", name: "Russian", native: "Русский" },
  { code: "ar", name: "Arabic", native: "العربية" },
];

/** Resolve a code or English name to a catalog entry (English fallback). */
export const resolveLanguage = (value) => {
  if (!value) return LANGUAGES[0];

  const key = String(value).trim().toLowerCase();

  return (
    LANGUAGES.find(
      (language) =>
        language.code === key || language.name.toLowerCase() === key
    ) || LANGUAGES[0]
  );
};

/**
 * Prompt fragment that makes Gemini answer in the chosen language.
 * Returns "" for English so existing prompts stay untouched.
 */
export const languageInstruction = (value, { json = false } = {}) => {
  const language = resolveLanguage(value);
  if (language.code === "en") return "";

  const target =
    language.native === language.name
      ? language.name
      : `${language.name} (${language.native})`;

  if (json) {
    return `Language: Write every human-readable string value in ${target}. Keep JSON keys, numbers, codes, and technical keywords exactly as specified.`;
  }

  return `Language: Write your entire response in ${target}, including headings, labels, and explanations. Keep code, file names, column names, numbers, and technical identifiers unchanged.`;
};
