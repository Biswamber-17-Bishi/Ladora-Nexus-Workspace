import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  ArrowLeftRight,
  ArrowRight,
  Clock3,
  Copy,
  History,
  Languages,
  RotateCcw,
  Sparkles,
  Square,
  Trash2,
  Volume2,
} from "lucide-react";

import translatorService from "../../services/translatorService";
import PageHeader from "../../components/shared/PageHeader";
import Panel from "../../components/shared/Panel";
import ModuleShell from "../../components/shared/ModuleShell";
import Button from "../../components/ui/Button";
import EmptyState from "../../components/ui/EmptyState";
import { fieldClass } from "../../styles/fieldClasses";

/**
 * Language catalog. `name` is what the backend prompt expects; `native`
 * and `code` are presentation / speech-synthesis helpers only.
 */
const LANGUAGES = [
  { name: "English", native: "English", code: "en-US" },
  { name: "Hindi", native: "हिन्दी", code: "hi-IN" },
  { name: "Odia", native: "ଓଡ଼ିଆ", code: "or-IN" },
  { name: "Bengali", native: "বাংলা", code: "bn-IN" },
  { name: "Tamil", native: "தமிழ்", code: "ta-IN" },
  { name: "Telugu", native: "తెలుగు", code: "te-IN" },
  { name: "Kannada", native: "ಕನ್ನಡ", code: "kn-IN" },
  { name: "Malayalam", native: "മലയാളം", code: "ml-IN" },
  { name: "Punjabi", native: "ਪੰਜਾਬੀ", code: "pa-IN" },
  { name: "Gujarati", native: "ગુજરાતી", code: "gu-IN" },
  { name: "Marathi", native: "मराठी", code: "mr-IN" },
  { name: "Urdu", native: "اردو", code: "ur-PK" },
  { name: "French", native: "Français", code: "fr-FR" },
  { name: "German", native: "Deutsch", code: "de-DE" },
  { name: "Spanish", native: "Español", code: "es-ES" },
  { name: "Italian", native: "Italiano", code: "it-IT" },
  { name: "Portuguese", native: "Português", code: "pt-PT" },
  { name: "Japanese", native: "日本語", code: "ja-JP" },
  { name: "Korean", native: "한국어", code: "ko-KR" },
  { name: "Chinese", native: "中文", code: "zh-CN" },
  { name: "Russian", native: "Русский", code: "ru-RU" },
  { name: "Arabic", native: "العربية", code: "ar-SA" },
];

const QUICK_TARGETS = [
  "Hindi",
  "Odia",
  "Bengali",
  "Tamil",
  "Telugu",
  "Marathi",
  "French",
  "Spanish",
  "Japanese",
  "Arabic",
  "German",
  "Chinese",
];

const SAMPLE_PHRASES = [
  "Hello, how are you?",
  "Thank you for your help.",
  "Where is the nearest railway station?",
];

const languageLabel = (language) =>
  language.native === language.name
    ? language.name
    : `${language.name} — ${language.native}`;

export default function TranslatorPage() {
  const [text, setText] = useState("");
  const [translatedText, setTranslatedText] = useState("");

  const [sourceLanguage, setSourceLanguage] = useState("auto");
  const [targetLanguage, setTargetLanguage] = useState("English");

  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const targetMeta = useMemo(
    () => LANGUAGES.find((language) => language.name === targetLanguage),
    [targetLanguage]
  );

  const fetchHistory = async () => {
    try {
      const res = await translatorService.getHistory();
      setHistory(res.history || []);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    let alive = true;

    translatorService
      .getHistory()
      .then((res) => {
        if (alive) setHistory(res.history || []);
      })
      .catch((error) => console.error(error));

    return () => {
      alive = false;
    };
  }, []);

  // Stop any in-flight speech when leaving the page.
  useEffect(() => {
    return () => {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleTranslate = async () => {
    if (!text.trim()) {
      return toast.error("Please enter text to translate.");
    }

    try {
      setLoading(true);

      const res = await translatorService.translate({
        text,
        sourceLanguage,
        targetLanguage,
      });

      if (res?.success === false || !res?.translation?.translatedText) {
        throw new Error(res?.message || "Translation failed.");
      }

      setTranslatedText(res.translation.translatedText);

      toast.success("Translation completed!");

      await fetchHistory();
    } catch (error) {
      console.error(error);

      toast.error(error.response?.data?.message || error.message || "Translation failed.");
    } finally {
      setLoading(false);
    }
  };

  // Enter translates; Shift+Enter adds a line break in the source text.
  const handleSourceKeyDown = (event) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      if (!loading) handleTranslate();
    }
  };

  const handleCopy = async (value = translatedText) => {
    if (!value.trim()) {
      return toast.error("Nothing to copy.");
    }

    await navigator.clipboard.writeText(value);

    toast.success("Copied to clipboard!");
  };

  const handleSpeak = () => {
    if (!translatedText.trim()) {
      return toast.error("Translate something first.");
    }

    if (!("speechSynthesis" in window)) {
      return toast.error("Text-to-speech is not supported in this browser.");
    }

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(translatedText);
    utterance.lang = targetMeta?.code || "en-US";
    utterance.rate = 0.98;

    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleClear = () => {
    setText("");
    setTranslatedText("");
    window.speechSynthesis?.cancel();
    setIsSpeaking(false);
  };

  const handleSwap = () => {
    if (sourceLanguage === "auto") return;

    const temp = sourceLanguage;

    setSourceLanguage(targetLanguage);
    setTargetLanguage(temp);

    setText(translatedText);
    setTranslatedText(text);
  };

  const handleDelete = async (id) => {
    try {
      await translatorService.deleteTranslation(id);

      toast.success("Deleted successfully.");

      await fetchHistory();
    } catch {
      toast.error("Failed to delete.");
    }
  };

  const handleRestore = (item) => {
    setSourceLanguage(item.sourceLanguage || "auto");
    setTargetLanguage(item.targetLanguage || "English");
    setText(item.originalText || "");
    setTranslatedText(item.translatedText || "");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <ModuleShell module="translator" className="space-y-6 text-ink">
      <PageHeader
        eyebrow="Multilingual studio"
        icon={Languages}
        title="Translate anything, naturally"
        description="Translate text across 22 languages while preserving meaning, tone, and context — then reuse anything from your history."
        actions={
          <Button
            plain
            variant="secondary"
            size="md"
            leftIcon={<History size={17} />}
            onClick={() =>
              document
                .getElementById("translation-history")
                ?.scrollIntoView({ behavior: "smooth", block: "start" })
            }
          >
            History ({history.length})
          </Button>
        }
      />

      {/* Language toolbar */}
      <div className="module-surface flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:p-4">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <Languages size={17} className="module-text shrink-0" aria-hidden="true" />
          <select
            id="translator-source"
            value={sourceLanguage}
            onChange={(e) => setSourceLanguage(e.target.value)}
            aria-label="Source language"
            className={fieldClass}
          >
            <option value="auto">Auto detect</option>
            {LANGUAGES.map((language) => (
              <option key={language.name} value={language.name}>
                {languageLabel(language)}
              </option>
            ))}
          </select>
        </div>

        <Button
          plain
          size="iconMd"
          variant="moduleSoft"
          onClick={handleSwap}
          disabled={sourceLanguage === "auto"}
          title={
            sourceLanguage === "auto"
              ? "Choose a source language to swap"
              : "Swap languages"
          }
          aria-label="Swap languages"
          className="mx-auto shrink-0 sm:mx-0"
        >
          <ArrowLeftRight size={17} aria-hidden="true" />
        </Button>

        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span className="module-text shrink-0" aria-hidden="true">
            <ArrowRight size={17} />
          </span>
          <select
            id="translator-target"
            value={targetLanguage}
            onChange={(e) => setTargetLanguage(e.target.value)}
            aria-label="Target language"
            className={fieldClass}
          >
            {LANGUAGES.map((language) => (
              <option key={language.name} value={language.name}>
                {languageLabel(language)}
              </option>
            ))}
          </select>
        </div>

        <Button
          plain
          variant="module"
          size="md"
          onClick={handleTranslate}
          disabled={loading || !text.trim()}
          loading={loading}
          leftIcon={<Sparkles size={17} />}
          className="shrink-0"
        >
          {loading ? "Translating…" : "Translate"}
        </Button>
      </div>

      {/* Editor / result */}
      <div className="grid gap-4 xl:grid-cols-2">
        <Panel
          className="flex min-h-[360px] flex-col"
          bodyClassName="flex min-h-0 flex-1 flex-col"
          padded={false}
        >
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-faint">
                Source
              </p>
              <p className="truncate text-sm font-semibold text-ink">
                {sourceLanguage === "auto" ? "Detected automatically" : sourceLanguage}
              </p>
            </div>

            <span className="shrink-0 rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-faint">
              {text.length} chars
            </span>
          </div>

          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleSourceKeyDown}
            rows={10}
            aria-label="Text to translate"
            placeholder="Type or paste the text you want to translate…"
            className="min-h-[220px] flex-1 resize-none bg-transparent px-5 py-4 text-[15px] leading-7 text-ink outline-none placeholder:text-faint"
          />

          <div className="flex flex-wrap items-center gap-2 border-t border-line px-5 py-3">
            <span className="mr-1 text-xs text-faint">Try:</span>
            {SAMPLE_PHRASES.map((phrase) => (
              <button
                key={phrase}
                type="button"
                onClick={() => setText(phrase)}
                className="rounded-full border border-line bg-surface-2/70 px-2.5 py-1 text-xs text-muted transition-colors hover:border-[var(--module-ring)] hover:text-ink"
              >
                {phrase}
              </button>
            ))}

            {text && (
              <Button
                plain
                variant="ghost"
                size="sm"
                onClick={handleClear}
                className="ml-auto h-7 px-2 text-xs"
              >
                Clear
              </Button>
            )}

            <span
              className={`hidden text-[11px] text-faint sm:inline ${
                text ? "" : "ml-auto"
              }`}
            >
              Enter to translate · Shift+Enter for a new line
            </span>
          </div>
        </Panel>

        <Panel
          className="flex min-h-[360px] flex-col"
          bodyClassName="flex min-h-0 flex-1 flex-col"
          padded={false}
        >
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-faint">
                Translation
              </p>
              <p className="flex items-center gap-1.5 truncate text-sm font-semibold text-ink">
                <span>{targetLanguage}</span>
                {targetMeta && targetMeta.native !== targetMeta.name && (
                  <span className="text-xs font-normal text-faint">
                    {targetMeta.native}
                  </span>
                )}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <Button
                plain
                variant="ghost"
                size="icon"
                onClick={handleSpeak}
                disabled={!translatedText}
                aria-label={isSpeaking ? "Stop reading aloud" : "Read translation aloud"}
                title={isSpeaking ? "Stop reading aloud" : "Read aloud"}
              >
                {isSpeaking ? <Square size={16} /> : <Volume2 size={17} />}
              </Button>
              <Button
                plain
                variant="ghost"
                size="icon"
                onClick={() => handleCopy()}
                disabled={!translatedText}
                aria-label="Copy translation"
                title="Copy translation"
              >
                <Copy size={17} />
              </Button>
            </div>
          </div>

          {translatedText ? (
            <div className="flex-1 overflow-y-auto px-5 py-4">
              <p className="whitespace-pre-wrap break-words text-[15px] leading-7 text-ink">
                {translatedText}
              </p>
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
              <span className="module-icon mb-4 flex h-12 w-12 items-center justify-center rounded-2xl">
                <Languages size={22} aria-hidden="true" />
              </span>
              <p className="text-sm font-medium text-ink">
                Your translation appears here
              </p>
              <p className="mt-1 max-w-xs text-xs leading-6 text-faint">
                Pick a target language, add your text, then press Translate.
              </p>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-line px-5 py-3">
            <span className="text-xs text-faint">
              {translatedText.length} characters
            </span>
            {translatedText && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium module-text">
                <Sparkles size={13} aria-hidden="true" />
                Ready to use
              </span>
            )}
          </div>
        </Panel>
      </div>

      {/* Multilingual coverage */}
      <Panel
        icon={Languages}
        title="Quick target languages"
        description="One tap switches the destination language — native scripts included."
      >
        <div className="flex flex-wrap gap-2">
          {QUICK_TARGETS.map((name) => {
            const meta = LANGUAGES.find((language) => language.name === name);
            const active = targetLanguage === name;

            return (
              <button
                key={name}
                type="button"
                onClick={() => setTargetLanguage(name)}
                aria-pressed={active}
                className={`group flex items-center gap-2 rounded-xl border px-3 py-2 text-left transition-colors ${
                  active
                    ? "module-chip"
                    : "border-line bg-surface-2/50 text-muted hover:border-[var(--module-ring)] hover:text-ink"
                }`}
              >
                <span
                  className={`text-sm font-semibold leading-none ${
                    active ? "" : "text-ink"
                  }`}
                >
                  {meta?.native}
                </span>
                <span className="text-[11px] font-medium">{name}</span>
              </button>
            );
          })}
        </div>
      </Panel>

      {/* History */}
      <div id="translation-history" className="scroll-mt-24">
        <Panel
          icon={History}
          title="Recent translations"
          description="Your last 20 translations, ready to restore or copy."
          actions={
            history.length > 0 && (
              <span className="rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-faint">
                {history.length} saved
              </span>
            )
          }
        >
          {history.length === 0 ? (
            <EmptyState
              icon={History}
              title="No translation history yet"
              description="Your completed translations will appear here so you can reuse them anytime."
            />
          ) : (
            <ul className="space-y-2.5">
              {history.map((item) => (
                <li
                  key={item._id}
                  className="group rounded-xl border border-line bg-bg-deep/40 p-3.5 transition-colors hover:border-[var(--module-ring)] sm:p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="module-chip inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold">
                      <span>{item.sourceLanguage === "auto" ? "Auto" : item.sourceLanguage}</span>
                      <ArrowRight size={12} aria-hidden="true" />
                      <span>{item.targetLanguage}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-[11px] text-faint">
                        <Clock3 size={12} aria-hidden="true" />
                        {new Date(item.createdAt).toLocaleString()}
                      </span>

                      <div className="flex items-center gap-0.5">
                        <Button
                          plain
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRestore(item)}
                          aria-label="Restore translation in editor"
                          title="Restore in editor"
                          className="h-8 w-8"
                        >
                          <RotateCcw size={15} />
                        </Button>
                        <Button
                          plain
                          variant="ghost"
                          size="icon"
                          onClick={() => handleCopy(item.translatedText)}
                          aria-label="Copy saved translation"
                          title="Copy translation"
                          className="h-8 w-8"
                        >
                          <Copy size={15} />
                        </Button>
                        <Button
                          plain
                          variant="dangerGhost"
                          size="icon"
                          onClick={() => handleDelete(item._id)}
                          aria-label="Delete translation"
                          title="Delete"
                          className="h-8 w-8"
                        >
                          <Trash2 size={15} />
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    <div className="min-w-0">
                      <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-faint">
                        Original
                      </p>
                      <p className="line-clamp-2 break-words text-sm leading-6 text-muted">
                        {item.originalText}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-faint">
                        Translation
                      </p>
                      <p className="line-clamp-2 break-words text-sm leading-6 text-ink">
                        {item.translatedText}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </ModuleShell>
  );
}
