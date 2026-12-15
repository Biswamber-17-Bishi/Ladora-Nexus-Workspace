/**
 * Shared output-language catalog.
 *
 * Every module that asks the AI to write something (chat, PDF, resume,
 * email, voice, image prompts and dataset answers) uses the same list, so
 * the choice a user makes in one module carries over to the others.
 *
 * `code` is the short value sent to the backend, `name` is the English
 * language name used in AI prompts, `native` is what users see, and
 * `speech` is the BCP-47 locale for browser speech APIs.
 */
export const OUTPUT_LANGUAGES = [
  { code: "en", name: "English", native: "English", speech: "en-US" },
  { code: "hi", name: "Hindi", native: "हिन्दी", speech: "hi-IN" },
  { code: "or", name: "Odia", native: "ଓଡ଼ିଆ", speech: "or-IN" },
  { code: "bn", name: "Bengali", native: "বাংলা", speech: "bn-IN" },
  { code: "ta", name: "Tamil", native: "தமிழ்", speech: "ta-IN" },
  { code: "te", name: "Telugu", native: "తెలుగు", speech: "te-IN" },
  { code: "kn", name: "Kannada", native: "ಕನ್ನಡ", speech: "kn-IN" },
  { code: "ml", name: "Malayalam", native: "മലയാളം", speech: "ml-IN" },
  { code: "pa", name: "Punjabi", native: "ਪੰਜਾਬੀ", speech: "pa-IN" },
  { code: "gu", name: "Gujarati", native: "ગુજરાતી", speech: "gu-IN" },
  { code: "mr", name: "Marathi", native: "मराठी", speech: "mr-IN" },
  { code: "ur", name: "Urdu", native: "اردو", speech: "ur-PK" },
  { code: "fr", name: "French", native: "Français", speech: "fr-FR" },
  { code: "de", name: "German", native: "Deutsch", speech: "de-DE" },
  { code: "es", name: "Spanish", native: "Español", speech: "es-ES" },
  { code: "it", name: "Italian", native: "Italiano", speech: "it-IT" },
  { code: "pt", name: "Portuguese", native: "Português", speech: "pt-PT" },
  { code: "ja", name: "Japanese", native: "日本語", speech: "ja-JP" },
  { code: "ko", name: "Korean", native: "한국어", speech: "ko-KR" },
  { code: "zh", name: "Chinese", native: "中文", speech: "zh-CN" },
  { code: "ru", name: "Russian", native: "Русский", speech: "ru-RU" },
  { code: "ar", name: "Arabic", native: "العربية", speech: "ar-SA" },
];

export const DEFAULT_LANGUAGE = "en";

/** Resolve a stored code (or an English name) to a catalog entry. */
export const getLanguage = (value) => {
  if (!value) return OUTPUT_LANGUAGES[0];

  const key = String(value).trim().toLowerCase();

  return (
    OUTPUT_LANGUAGES.find(
      (language) =>
        language.code === key || language.name.toLowerCase() === key
    ) || OUTPUT_LANGUAGES[0]
  );
};

/** Human label: "हिन्दी · Hindi" (or just "English"). */
export const languageLabel = (value) => {
  const language = getLanguage(value);

  return language.native === language.name
    ? language.name
    : `${language.native} · ${language.name}`;
};

/** BCP-47 locale for speech synthesis / recognition. */
export const speechLocale = (value) => getLanguage(value).speech;
