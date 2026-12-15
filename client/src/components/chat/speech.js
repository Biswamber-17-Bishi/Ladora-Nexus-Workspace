/**
 * Chat text-to-speech (browser speechSynthesis).
 *
 * Module-level singleton: only one message speaks at a time, and any
 * message bubble can render the correct controls by subscribing here.
 * Push-to-talk playback only — this is NOT a full-duplex voice session.
 */

const listeners = new Set();
let snapshot = { state: "idle", source: null };

export const getTTSSnapshot = () => snapshot;

export const subscribeTTS = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

const setSnap = (next) => {
  snapshot = { ...snapshot, ...next };
  listeners.forEach((fn) => fn());
};

export const ttsSupported = () =>
  typeof window !== "undefined" && "speechSynthesis" in window;

// Chrome stops utterances longer than ~15s; periodic resume works around it.
let keepAlive = null;
const clearKeepAlive = () => {
  if (keepAlive) {
    clearInterval(keepAlive);
    keepAlive = null;
  }
};

/** Strip Markdown noise so the speech engine reads prose, not syntax. */
export const stripForSpeech = (md) =>
  String(md || "")
    .replace(/```[\s\S]*?```/g, " (code block) ")
    .replace(/~~~/g, "")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/^\s{0,3}>\s?/gm, "")
    .replace(/^\s*\|?[\s:|-]*-[\s:|-]*$/gm, "") // table separator rows
    .replace(/[*_~]+/g, "")
    .replace(/\|/g, " ")
    .replace(/\$+/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 8000);

export const speakText = (text, source, { lang = "en-US", rate = 1, pitch = 1 } = {}) => {
  if (!ttsSupported()) return;
  const cleaned = stripForSpeech(text);
  if (!cleaned) return;

  window.speechSynthesis.cancel();
  clearKeepAlive();

  const u = new SpeechSynthesisUtterance(cleaned);
  u.lang = lang || "en-US";
  u.rate = rate;
  u.pitch = pitch;
  u.onstart = () => setSnap({ state: "speaking", source });
  u.onend = () => {
    clearKeepAlive();
    setSnap({ state: "idle", source: null });
  };
  u.onerror = () => {
    clearKeepAlive();
    setSnap({ state: "idle", source: null });
  };

  window.speechSynthesis.speak(u);
  setSnap({ state: "speaking", source });

  keepAlive = setInterval(() => {
    if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
  }, 8000);
};

export const pauseTTS = () => {
  if (!ttsSupported()) return;
  window.speechSynthesis.pause();
  setSnap({ state: "paused" });
};

export const resumeTTS = () => {
  if (!ttsSupported()) return;
  window.speechSynthesis.resume();
  setSnap({ state: "speaking" });
};

export const stopTTS = () => {
  if (!ttsSupported()) return;
  clearKeepAlive();
  window.speechSynthesis.cancel();
  setSnap({ state: "idle", source: null });
};
