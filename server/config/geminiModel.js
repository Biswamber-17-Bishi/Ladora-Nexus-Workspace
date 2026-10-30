// Single source of truth for Gemini model selection.
//
// Google retires model aliases over time (e.g. gemini-2.5-* models now return
// 404 "no longer available to new users"). Keeping the model name here lets us
// update it in one place, and override it per-environment via .env without
// touching code:
//
//   GEMINI_MODEL=gemini-3.5-flash-lite   # optional override
//
// "gemini-3.5-flash-lite" is the currently verified-working successor of the
// old gemini-2.5-flash-lite alias for this API key.
export const GEMINI_TEXT_MODEL =
  process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
