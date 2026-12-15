import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUp,
  Check,
  Copy,
  ImagePlus,
  Loader2,
  Mic,
  Minus,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";

import LaddloTeddy from "./LaddloTeddy";
import MarkdownContent from "../chat/MarkdownContent";
import useDictation from "../chat/useDictation";
import {
  getTTSSnapshot,
  speakText,
  stopTTS,
  subscribeTTS,
  ttsSupported,
} from "../chat/speech";
import { useAuth } from "../../context/auth";
import { OUTPUT_LANGUAGES, getLanguage, speechLocale } from "../../data/languages";
import {
  setOutputLanguage,
  useOutputLanguage,
} from "../../lib/outputLanguage";
import { streamLaddloAssistant } from "../../services/laddloAssistantService";

const MAX_IMAGE_BYTES = 6 * 1024 * 1024;
const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
const HIDDEN_ROUTES = ["/login", "/register"];

const PAGE_PROMPTS = {
  home: [
    "What can Ladora Nexus do?",
    "How do I create an account?",
    "Which module fits my task?",
  ],
  dashboard: [
    "Which module fits my task?",
    "How do I clean a dataset?",
    "Where do I start?",
  ],
  chat: [
    "Help me write a better prompt",
    "What can I attach to a chat?",
    "How do saved conversations work?",
  ],
  pdf: [
    "How do I summarise a PDF?",
    "What can PDF Intelligence extract?",
    "Which output type should I pick?",
  ],
  resume: [
    "How do I improve my resume?",
    "What does ATS feedback mean?",
    "Which resume template should I use?",
  ],
  translator: [
    "How do I keep tone when translating?",
    "Can I translate a whole document?",
    "Which languages are supported?",
  ],
  image: [
    "Help me write an image prompt",
    "What makes a good image prompt?",
    "How does image-to-image work?",
  ],
  email: [
    "Draft a professional email",
    "How do I change the tone?",
    "What details should I include?",
  ],
  voice: [
    "How does the voice assistant work?",
    "Why does it ask for microphone access?",
    "Can I read the transcript?",
  ],
  data: [
    "What can Data Analyzer tell me?",
    "How is it different from Data Cleaning?",
    "How do I ask a good data question?",
  ],
  cleaning: [
    "How do I clean a dataset safely?",
    "Which cleaning step should I use first?",
    "How do I export a report?",
  ],
};

const findPageKey = (pathname) => {
  const path = String(pathname || "/dashboard");

  if (path === "/" || path === "") return "home";
  if (path === "/dashboard" || path === "/dashboard/") return "dashboard";
  if (path.startsWith("/dashboard/chat")) return "chat";
  if (path.startsWith("/dashboard/pdf")) return "pdf";
  if (path.startsWith("/dashboard/resume")) return "resume";
  if (path.startsWith("/dashboard/translator")) return "translator";
  if (path.startsWith("/dashboard/image")) return "image";
  if (path.startsWith("/dashboard/email")) return "email";
  if (path.startsWith("/dashboard/voice")) return "voice";
  if (path.startsWith("/dashboard/data-analyzer")) return "data";
  if (path.startsWith("/dashboard/data-cleaning") || path.startsWith("/dashboard/laddlo")) {
    return "cleaning";
  }

  return "dashboard";
};

const pageLabel = (pathname) => {
  const key = findPageKey(pathname);
  const labels = {
    home: "Ladora Nexus",
    dashboard: "Dashboard",
    chat: "AI Chat",
    pdf: "PDF Intelligence",
    resume: "Resume Builder",
    translator: "Translator",
    image: "Image AI",
    email: "Email Generator",
    voice: "Voice Assistant",
    data: "Data Analyzer",
    cleaning: "Data Cleaning",
  };

  return labels[key] || "Ladora Nexus";
};

const newId = () => `laddlo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const sourceFor = (id) => `laddlo-guide-${id}`;

const IconButton = ({ label, onClick, children, className = "", ...props }) => (
  <button
    type="button"
    title={label}
    aria-label={label}
    onClick={onClick}
    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-faint transition-colors hover:bg-surface-2 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--module)]/50 ${className}`}
    {...props}
  >
    {children}
  </button>
);

export default function LaddloAssistant() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const lang = useOutputLanguage();
  const language = getLanguage(lang);

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [image, setImage] = useState(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [copiedId, setCopiedId] = useState("");

  const panelRef = useRef(null);
  const inputRef = useRef(null);
  const fileRef = useRef(null);
  const scrollRef = useRef(null);
  const abortRef = useRef(null);
  const messagesRef = useRef(messages);
  const imageRef = useRef(image);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    imageRef.current = image;
  }, [image]);

  const tts = useSyncExternalStore(subscribeTTS, getTTSSnapshot);
  const dictation = useDictation({
    getValue: () => input,
    onTranscript: (text) => setInput(text),
    lang: speechLocale(lang),
  });

  const prompts = useMemo(
    () => PAGE_PROMPTS[findPageKey(pathname)] || PAGE_PROMPTS.dashboard,
    [pathname]
  );

  const currentPage = pageLabel(pathname);
  const hidden = HIDDEN_ROUTES.some((route) => pathname.startsWith(route));

  // Focus the composer when the panel opens, and close on Escape.
  useEffect(() => {
    if (!open) return;

    const timer = window.setTimeout(() => inputRef.current?.focus(), 120);
    const onKey = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("keydown", onKey);

    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Keep the newest message visible while tokens stream in.
  useEffect(() => {
    const node = scrollRef.current;
    if (!node) return;
    node.scrollTop = node.scrollHeight;
  }, [messages, sending]);

  // Stop speech and in-flight generation on unmount.
  useEffect(
    () => () => {
      abortRef.current?.abort();
      stopTTS();
      if (imageRef.current?.url) URL.revokeObjectURL(imageRef.current.url);
      for (const message of messagesRef.current) {
        if (message.imageUrl) URL.revokeObjectURL(message.imageUrl);
      }
    },
    []
  );

  const close = useCallback(() => {
    dictation.stop();
    stopTTS();
    setOpen(false);
  }, [dictation]);

  const clearConversation = useCallback(() => {
    abortRef.current?.abort();
    dictation.stop();
    stopTTS();
    setMessages([]);
    setError("");
    setInput("");
    setSending(false);

    if (imageRef.current?.url) URL.revokeObjectURL(imageRef.current.url);
    setImage(null);

    for (const message of messagesRef.current) {
      if (message.imageUrl) URL.revokeObjectURL(message.imageUrl);
    }
  }, [dictation]);

  const chooseImage = useCallback((file) => {
    if (!file) return;

    if (!IMAGE_TYPES.includes(file.type)) {
      setError("Attach a PNG, JPG, WEBP or GIF screenshot.");
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setError("That image is larger than 6 MB. Please choose a smaller screenshot.");
      return;
    }

    setError("");
    setImage((current) => {
      if (current?.url) URL.revokeObjectURL(current.url);
      return { file, url: URL.createObjectURL(file), name: file.name };
    });
  }, []);

  const removeImage = useCallback(() => {
    if (image?.url) URL.revokeObjectURL(image.url);
    setImage(null);
  }, [image]);

  const stopGeneration = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
  }, []);

  const send = useCallback(async () => {
    const text = input.trim();
    if (sending) return;

    if (!text && !image?.file) {
      setError("Type a question or attach an image first.");
      return;
    }

    dictation.stop();
    stopTTS();
    abortRef.current?.abort();

    const controller = new AbortController();
    abortRef.current = controller;
    setError("");

    const userMessage = {
      id: newId(),
      role: "user",
      text,
      imageUrl: image?.url || "",
      imageName: image?.name || "",
    };
    const assistantId = newId();
    const history = messages
      .filter((message) => message.text?.trim())
      .map((message) => ({
        role: message.role,
        text: message.text,
      }));

    setMessages((current) => [
      ...current,
      userMessage,
      {
        id: assistantId,
        role: "assistant",
        text: "",
        streaming: true,
      },
    ]);
    setInput("");
    setImage(null);
    setSending(true);

    try {
      const answer = await streamLaddloAssistant(
        {
          message: text,
          history,
          image: image?.file || null,
          path: pathname,
          pageTitle: currentPage,
          language: lang,
        },
        {
          signal: controller.signal,
          onDelta: (delta) => {
            setMessages((current) =>
              current.map((message) =>
                message.id === assistantId
                  ? { ...message, text: `${message.text}${delta}` }
                  : message
              )
            );
          },
          onDone: (finalText) => {
            setMessages((current) =>
              current.map((message) =>
                message.id === assistantId
                  ? { ...message, text: finalText, streaming: false }
                  : message
              )
            );
          },
        }
      );

      if (autoSpeak && answer) {
        speakText(answer, sourceFor(assistantId), {
          lang: speechLocale(lang),
        });
      }
    } catch (sendError) {
      if (sendError.name === "AbortError") {
        setMessages((current) =>
          current.map((message) =>
            message.id === assistantId
              ? {
                  ...message,
                  streaming: false,
                  text: message.text || "Generation stopped.",
                }
              : message
          )
        );
      } else {
        setMessages((current) =>
          current.filter((message) => message.id !== assistantId)
        );
        setError(sendError.message || "Laddlo could not answer right now.");
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setSending(false);
    }
  }, [
    autoSpeak,
    currentPage,
    dictation,
    image,
    input,
    lang,
    messages,
    pathname,
    sending,
  ]);

  const copy = async (message) => {
    try {
      await navigator.clipboard.writeText(message.text || "");
      setCopiedId(message.id);
      window.setTimeout(() => setCopiedId(""), 1500);
    } catch {
      /* clipboard can be unavailable */
    }
  };

  const toggleSpeak = (message) => {
    if (!ttsSupported()) return;

    const source = sourceFor(message.id);
    if (tts.source === source && tts.state !== "idle") {
      stopTTS();
      return;
    }

    speakText(message.text, source, { lang: speechLocale(lang) });
  };

  const handleMarkdownClick = (event) => {
    const anchor = event.target.closest?.("a");
    if (!anchor) return;

    const href = anchor.getAttribute("href") || "";
    if (href.startsWith("/") && !href.startsWith("//")) {
      event.preventDefault();
      navigate(href);
      close();
    }
  };

  const handleKeyDown = (event) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      send();
    }
  };

  const handlePaste = (event) => {
    const item = Array.from(event.clipboardData?.items || []).find((entry) =>
      entry.type.startsWith("image/")
    );
    if (item) {
      const file = item.getAsFile();
      if (file) chooseImage(file);
    }
  };

  if (hidden) return null;

  const canSend = Boolean(input.trim() || image?.file) && !sending;

  return (
    <div
      data-module="laddlo"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-end p-3 sm:inset-auto sm:bottom-5 sm:right-5 sm:p-0"
    >
      <AnimatePresence mode="wait">
        {open ? (
          <motion.section
            key="laddlo-panel"
            ref={panelRef}
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 420, damping: 34 }}
            role="dialog"
            aria-label="Laddlo, your Ladora Nexus guide"
            className="pointer-events-auto flex h-[min(720px,calc(100dvh-1.5rem))] w-full max-w-[430px] flex-col overflow-hidden rounded-2xl border border-[var(--module-ring)] bg-bg-deep/95 shadow-[0_24px_80px_-20px_rgba(0,0,0,0.85)] backdrop-blur-xl sm:h-[min(700px,calc(100dvh-2.5rem))] sm:w-[400px]"
          >
            {/* Header */}
            <header className="relative shrink-0 overflow-hidden border-b border-line px-4 pb-3 pt-3.5">
              <div
                className="pointer-events-none absolute inset-0 opacity-70"
                style={{
                  background:
                    "radial-gradient(120% 120% at 0% 0%, var(--module-soft) 0%, transparent 58%)",
                }}
                aria-hidden="true"
              />
              <div className="relative flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--module-ring)] bg-[var(--module-soft)] text-[var(--module-text)] shadow-inner">
                  <LaddloTeddy size={27} />
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h2 className="text-[15px] font-semibold tracking-tight text-ink">
                      Laddlo
                    </h2>
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-emerald-300">
                      <span className="h-1 w-1 rounded-full bg-emerald-300" />
                      Guide
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-muted">
                    Here to guide you · {currentPage}
                  </p>
                </div>

                <div className="flex items-center gap-0.5">
                  <IconButton
                    label="Clear conversation"
                    onClick={clearConversation}
                  >
                    <RotateCcw size={15} />
                  </IconButton>
                  <IconButton label="Minimise Laddlo" onClick={close}>
                    <Minus size={16} />
                  </IconButton>
                  <IconButton label="Close Laddlo" onClick={close}>
                    <X size={16} />
                  </IconButton>
                </div>
              </div>

              <div className="relative mt-3 flex items-center gap-2">
                <label htmlFor="laddlo-language" className="sr-only">
                  Reply language
                </label>
                <select
                  id="laddlo-language"
                  value={lang}
                  onChange={(event) => setOutputLanguage(event.target.value)}
                  className="h-8 min-w-0 max-w-[150px] rounded-lg border border-line bg-surface-2 px-2.5 text-[11px] font-medium text-muted outline-none transition-colors hover:text-ink focus:border-[var(--module)]/60"
                  title={`Laddlo replies in ${language.name}`}
                >
                  {OUTPUT_LANGUAGES.map((option) => (
                    <option key={option.code} value={option.code}>
                      {option.native}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => {
                    if (autoSpeak) stopTTS();
                    setAutoSpeak((value) => !value);
                  }}
                  title={autoSpeak ? "Spoken replies are on" : "Spoken replies are off"}
                  aria-pressed={autoSpeak}
                  className={`ml-auto inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-medium transition-colors ${
                    autoSpeak
                      ? "border-[var(--module-ring)] bg-[var(--module-soft)] text-[var(--module-text)]"
                      : "border-line bg-surface-2 text-muted hover:text-ink"
                  }`}
                >
                  {autoSpeak ? <Volume2 size={13} /> : <VolumeX size={13} />}
                  <span className="hidden sm:inline">
                    {autoSpeak ? "Voice on" : "Voice off"}
                  </span>
                </button>
              </div>
            </header>

            {/* Conversation */}
            <div
              ref={scrollRef}
              role="log"
              aria-live="polite"
              aria-busy={sending}
              aria-label="Conversation with Laddlo"
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4"
            >
              {!messages.length ? (
                <div className="flex h-full flex-col justify-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--module-ring)] bg-[var(--module-soft)] text-[var(--module-text)]">
                    <LaddloTeddy size={38} />
                  </div>
                  <h3 className="mt-4 text-center text-lg font-semibold tracking-tight text-ink">
                    Hi{user?.name ? `, ${String(user.name).split(" ")[0]}` : ""} — I'm Laddlo.
                  </h3>
                  <p className="mx-auto mt-2 max-w-[18rem] text-center text-[13px] leading-6 text-muted">
                    I can help you find the right module, explain a screen, and plan
                    your next step. Ask in text, speak, or attach a screenshot.
                  </p>

                  <div className="mt-5 space-y-2">
                    {prompts.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => {
                          setInput(prompt);
                          inputRef.current?.focus();
                        }}
                        className="flex w-full items-center gap-2 rounded-xl border border-line bg-surface-1 px-3 py-2.5 text-left text-[12.5px] text-muted transition-colors hover:border-[var(--module-ring)] hover:bg-surface-2 hover:text-ink"
                      >
                        <Sparkles
                          size={13}
                          className="shrink-0 text-[var(--module-text)]"
                        />
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {messages.map((message) => {
                    const isUser = message.role === "user";
                    const streaming = message.streaming && !message.text;
                    const speaking =
                      tts.source === sourceFor(message.id) && tts.state !== "idle";

                    return (
                      <div
                        key={message.id}
                        className={`flex gap-2.5 ${isUser ? "justify-end" : "justify-start"}`}
                      >
                        {!isUser && (
                          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--module-ring)] bg-[var(--module-soft)] text-[var(--module-text)]">
                            <LaddloTeddy size={19} />
                          </span>
                        )}

                        <div
                          className={`min-w-0 ${
                            isUser
                              ? "max-w-[85%] rounded-2xl rounded-br-md border border-[var(--module-ring)] bg-[var(--module-soft)] px-3 py-2"
                              : "max-w-[92%] flex-1"
                          }`}
                        >
                          {message.imageUrl && (
                            <a
                              href={message.imageUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mb-2 block overflow-hidden rounded-xl border border-line"
                              title={message.imageName || "Attached image"}
                            >
                              <img
                                src={message.imageUrl}
                                alt={message.imageName || "Attached screenshot"}
                                className="max-h-40 w-full object-cover"
                              />
                            </a>
                          )}

                          {isUser ? (
                            <p className="whitespace-pre-wrap break-words text-[13px] leading-6 text-ink">
                              {message.text}
                            </p>
                          ) : streaming ? (
                            <div className="flex items-center gap-2 rounded-xl border border-line bg-surface-1 px-3 py-2 text-[12px] text-muted">
                              <Loader2
                                size={13}
                                className="animate-spin text-[var(--module-text)]"
                              />
                              Looking through the workspace…
                            </div>
                          ) : (
                            <div
                              onClick={handleMarkdownClick}
                              className="rounded-xl border border-line bg-surface-1 px-3 py-2"
                            >
                              <MarkdownContent text={message.text} />
                            </div>
                          )}

                          {!isUser && !streaming && (
                            <div className="mt-1 flex items-center gap-0.5">
                              <button
                                type="button"
                                onClick={() => copy(message)}
                                title="Copy answer"
                                aria-label="Copy answer"
                                className="flex h-7 w-7 items-center justify-center rounded-md text-faint transition-colors hover:bg-surface-2 hover:text-ink"
                              >
                                {copiedId === message.id ? (
                                  <Check size={13} />
                                ) : (
                                  <Copy size={13} />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleSpeak(message)}
                                title={speaking ? "Stop speaking" : "Read aloud"}
                                aria-label={speaking ? "Stop speaking" : "Read aloud"}
                                className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors hover:bg-surface-2 ${
                                  speaking
                                    ? "text-[var(--module-text)]"
                                    : "text-faint hover:text-ink"
                                }`}
                              >
                                {speaking ? (
                                  <Square size={11} fill="currentColor" />
                                ) : (
                                  <Volume2 size={13} />
                                )}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Composer */}
            <div className="shrink-0 border-t border-line bg-bg-deep px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2.5">
              {image && (
                <div className="mb-2 flex items-center gap-2 rounded-xl border border-line bg-surface-1 p-2">
                  <img
                    src={image.url}
                    alt={image.name || "Selected image"}
                    className="h-10 w-10 rounded-lg border border-line object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11px] font-medium text-ink">
                      {image.name || "Screenshot"}
                    </p>
                    <p className="text-[10px] text-faint">
                      {(image.file.size / 1024 / 1024).toFixed(2)} MB · ready to attach
                    </p>
                  </div>
                  <IconButton label="Remove image" onClick={removeImage}>
                    <X size={14} />
                  </IconButton>
                </div>
              )}

              {(dictation.listening || dictation.error) && (
                <div className="mb-2 flex items-center gap-2 px-1">
                  {dictation.listening ? (
                    <>
                      <span className="flex h-5 items-center gap-0.5" aria-hidden="true">
                        {dictation.levels.slice(-14).map((level, index) => (
                          <span
                            key={index}
                            className="w-[2px] rounded-full bg-[var(--module)]"
                            style={{ height: `${Math.max(4, level * 18)}px` }}
                          />
                        ))}
                      </span>
                      <span className="text-[10px] font-medium text-[var(--module-text)]">
                        Listening…
                      </span>
                      <button
                        type="button"
                        onClick={dictation.stop}
                        className="ml-auto text-[10px] text-faint underline-offset-2 hover:text-ink hover:underline"
                      >
                        Stop
                      </button>
                    </>
                  ) : (
                    <span className="text-[10px] leading-4 text-amber-300">
                      {dictation.error}
                    </span>
                  )}
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="mb-2 flex items-start justify-between gap-2 rounded-lg border border-red-400/25 bg-red-400/10 px-2.5 py-2 text-[11px] leading-4 text-red-200"
                >
                  <span>{error}</span>
                  <button
                    type="button"
                    onClick={() => setError("")}
                    className="shrink-0 text-red-300 hover:text-red-100"
                    aria-label="Dismiss error"
                  >
                    <X size={12} />
                  </button>
                </div>
              )}

              <div className="rounded-xl border border-line bg-surface-1 transition-colors focus-within:border-[var(--module)]/60">
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={handleKeyDown}
                  onPaste={handlePaste}
                  rows={1}
                  maxLength={6000}
                  disabled={sending}
                  placeholder={sending ? "Laddlo is answering…" : "Ask Laddlo anything…"}
                  aria-label="Message Laddlo"
                  className="max-h-32 min-h-[44px] w-full resize-none bg-transparent px-3 pt-3 text-[13px] leading-5 text-ink outline-none placeholder:text-faint disabled:opacity-60"
                />

                <div className="flex items-center gap-0.5 px-1.5 pb-1.5">
                  <IconButton
                    label="Attach a screenshot"
                    onClick={() => fileRef.current?.click()}
                    disabled={sending}
                  >
                    <ImagePlus size={15} />
                  </IconButton>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    className="hidden"
                    onChange={(event) => {
                      chooseImage(event.target.files?.[0]);
                      event.target.value = "";
                    }}
                  />

                  <IconButton
                    label={
                      dictation.listening
                        ? "Stop voice input"
                        : dictation.supported
                          ? "Dictate a question"
                          : "Voice input is not supported in this browser"
                    }
                    onClick={dictation.toggle}
                    disabled={sending || !dictation.supported}
                    className={
                      dictation.listening
                        ? "bg-red-500/15 text-red-400 hover:bg-red-500/20 hover:text-red-300"
                        : ""
                    }
                  >
                    {dictation.listening ? (
                      <Square size={12} fill="currentColor" />
                    ) : (
                      <Mic size={15} />
                    )}
                  </IconButton>

                  <span className="ml-auto hidden text-[9.5px] text-faint sm:block">
                    Enter to send
                  </span>

                  {sending ? (
                    <button
                      type="button"
                      onClick={stopGeneration}
                      title="Stop generating"
                      aria-label="Stop generating"
                      className="ml-1 flex h-8 w-8 items-center justify-center rounded-lg bg-red-500/15 text-red-300 transition-colors hover:bg-red-500/25"
                    >
                      <Square size={11} fill="currentColor" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={send}
                      disabled={!canSend}
                      title="Send"
                      aria-label="Send to Laddlo"
                      className="ml-1 flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--module)] text-[#132000] transition-opacity disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <ArrowUp size={16} strokeWidth={2.4} />
                    </button>
                  )}
                </div>
              </div>

              <p className="mt-1.5 text-center text-[9.5px] leading-4 text-faint">
                Laddlo guides the product. It never changes your data or runs code.
              </p>
            </div>
          </motion.section>
        ) : (
          <motion.button
            key="laddlo-launcher"
            type="button"
            onClick={() => setOpen(true)}
            initial={{ opacity: 0, y: 12, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 420, damping: 30 }}
            aria-label="Open Laddlo, your Ladora Nexus guide"
            aria-expanded={open}
            className="group pointer-events-auto flex h-12 items-center gap-2.5 rounded-full border border-[var(--module-ring)] bg-bg-deep/95 pl-2 pr-4 text-ink shadow-[0_12px_40px_-12px_rgba(0,0,0,0.9)] backdrop-blur-xl transition-colors hover:border-[var(--module)]/70 hover:bg-surface-1 sm:h-13"
          >
            <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-[var(--module-soft)] text-[var(--module-text)]">
              <LaddloTeddy size={23} />
              <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full border-2 border-bg-deep bg-emerald-400" />
            </span>
            <span className="text-[12.5px] font-semibold tracking-tight">
              Ask Laddlo
            </span>
            <ArrowUp
              size={13}
              className="text-faint transition-transform group-hover:-translate-y-0.5 group-hover:text-ink"
            />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
