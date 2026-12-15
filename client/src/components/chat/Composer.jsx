import { useEffect, useRef, useState } from "react";
import { Mic, Paperclip, SendHorizonal, Square, Wrench } from "lucide-react";

import useDictation from "./useDictation";
import { getToolsStatus } from "../../services/chatService";
import LanguageSelect from "../shared/LanguageSelect";

const STYLE_OPTIONS = [
  { value: "standard", label: "Standard" },
  { value: "concise", label: "Concise" },
  { value: "detailed", label: "Detailed" },
  { value: "friendly", label: "Friendly" },
];

// Mirrors the server-side allow-list (chatAttachment.middleware.js)
export const ATTACH_ACCEPT =
  ".pdf,.txt,.md,.markdown,.log,.csv,.xlsx,.png,.jpg,.jpeg,.webp";

export default function Composer({
  value,
  onChange,
  onSend,
  onStop,
  onFiles,
  streaming,
  disabled = false,
  style = "standard",
  onStyleChange,
  inputRef,
}) {
  const taRef = useRef(null);
  const fileRef = useRef(null);

  // Push-to-talk dictation: recognized speech is appended to the text that
  // was in the box when recording started, so it can be reviewed before sending.
  const dictation = useDictation({
    getValue: () => value,
    onTranscript: (text) => onChange(text),
  });

  // Tools popover: real availability from the server (never faked)
  const [toolsOpen, setToolsOpen] = useState(false);
  const [tools, setTools] = useState(null); // null = not fetched yet
  const [toolsError, setToolsError] = useState("");

  useEffect(() => {
    if (!toolsOpen || tools) return;
    let alive = true;
    getToolsStatus()
      .then((d) => {
        if (alive) setTools(d.tools || []);
      })
      .catch((e) => {
        if (alive) setToolsError(e.message || "Failed to load tool status.");
      });
    return () => {
      alive = false;
    };
  }, [toolsOpen, tools]);

  // Keep the textarea auto-growing with the content (max ~220px, then scroll)
  useEffect(() => {
    const el = taRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 220)}px`;
  }, [value]);

  const submit = () => {
    if (streaming || disabled || !value.trim()) return;
    onSend();
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <div className="border-t border-line bg-bg-deep px-4 py-3">
      <div className="mx-auto max-w-3xl">
        <div className="rounded-2xl border border-line bg-surface-1 transition-colors focus-within:border-accent/50">
          <textarea
            ref={(el) => {
              taRef.current = el;
              if (inputRef) inputRef.current = el;
            }}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            disabled={disabled}
            placeholder={streaming ? "Generating…" : "Ask anything…"}
            aria-label="Message"
            className="max-h-[220px] w-full resize-none bg-transparent px-4 pt-3.5 text-[15px] leading-6 text-ink outline-none placeholder:text-faint disabled:opacity-60"
          />

          {(dictation.listening || dictation.error) && (
            <div className="flex items-center gap-3 px-4 pb-1 pt-0.5">
              {dictation.listening ? (
                <>
                  <button
                    type="button"
                    title="Stop dictation"
                    aria-label="Stop dictation"
                    onClick={dictation.stop}
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-red-500/40 bg-red-500/10 text-red-400 transition-colors hover:bg-red-500/20"
                  >
                    <Square size={10} fill="currentColor" />
                  </button>
                  <div className="flex h-5 items-center gap-[2px]" aria-hidden="true">
                    {dictation.levels.map((lvl, i) => (
                      <span
                        key={i}
                        className="w-[3px] rounded-full bg-red-400/80 transition-[width] duration-75"
                        style={{ height: `${Math.max(10, lvl * 100)}%` }}
                      />
                    ))}
                  </div>
                  <span className="shrink-0 text-[11px] font-medium text-red-400">
                    Listening…
                  </span>
                  <span className="hidden truncate text-[11px] text-faint md:block">
                    Review the transcript below, then send
                  </span>
                </>
              ) : (
                <span className="text-[11px] text-red-400">{dictation.error}</span>
              )}
            </div>
          )}

          <div className="flex items-center justify-between gap-2 px-3 pb-2.5 pt-1">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <button
                type="button"
                title="Attach files (PDF, TXT, CSV, XLSX, images — max 10 MB)"
                aria-label="Attach files"
                onClick={() => fileRef.current?.click()}
                disabled={disabled}
                className="rounded-lg p-1.5 text-faint transition-colors hover:bg-surface-2 hover:text-ink disabled:opacity-50"
              >
                <Paperclip size={16} />
              </button>
              <input
                ref={fileRef}
                type="file"
                multiple
                accept={ATTACH_ACCEPT}
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.length) onFiles?.(e.target.files);
                  e.target.value = ""; // allow re-selecting the same file
                }}
              />
              <button
                type="button"
                title={
                  dictation.listening
                    ? "Stop dictation"
                    : dictation.supported
                      ? "Dictate message (browser speech input)"
                      : "Speech input isn't supported in this browser — try Chrome or Edge"
                }
                aria-label={dictation.listening ? "Stop dictation" : "Dictate message"}
                onClick={dictation.toggle}
                disabled={disabled || !dictation.supported}
                className={`rounded-lg p-1.5 transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                  dictation.listening
                    ? "bg-red-500/15 text-red-400 animate-pulse"
                    : "text-faint hover:bg-surface-2 hover:text-ink"
                }`}
              >
                <Mic size={16} />
              </button>
              <select
                value={style}
                onChange={(e) => onStyleChange?.(e.target.value)}
                disabled={streaming}
                aria-label="Response style"
                className="rounded-lg border border-line bg-surface-2 px-2 py-1 text-xs text-muted outline-none transition-colors hover:text-ink focus:border-accent/50 disabled:opacity-50"
              >
                {STYLE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <LanguageSelect id="chat-language" />
              <span className="relative">
                <button
                  type="button"
                  onClick={() => setToolsOpen((v) => !v)}
                  title="Which AI tools are available in this deployment"
                  aria-label="Tool availability"
                  aria-expanded={toolsOpen}
                  className={`rounded-lg p-1.5 transition-colors ${
                    toolsOpen
                      ? "bg-accent/15 text-accent"
                      : "text-faint hover:bg-surface-2 hover:text-ink"
                  }`}
                >
                  <Wrench size={15} />
                </button>
                {toolsOpen && (
                  <div className="absolute bottom-full left-0 z-30 mb-2 w-72 rounded-xl border border-line bg-surface-1 p-3 shadow-xl">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-semibold text-ink">
                        AI tools in this deployment
                      </span>
                      <button
                        type="button"
                        onClick={() => setToolsOpen(false)}
                        aria-label="Close"
                        className="rounded p-0.5 text-faint hover:text-ink"
                      >
                        ×
                      </button>
                    </div>
                    {toolsError ? (
                      <div className="text-[11px] leading-5 text-red-400">
                        {toolsError}{" "}
                        <button
                          type="button"
                          onClick={() => {
                            setToolsError("");
                            setTools(null);
                          }}
                          className="underline hover:text-red-300"
                        >
                          Retry
                        </button>
                      </div>
                    ) : !tools ? (
                      <span className="text-[11px] text-faint">Checking…</span>
                    ) : (
                      <ul className="space-y-2">
                        {tools.map((t) => (
                          <li key={t.name} className="flex items-start gap-2">
                            <span
                              title={t.available ? "Available" : "Unavailable"}
                              className={`mt-1 h-2 w-2 shrink-0 rounded-full ${
                                t.available ? "bg-emerald-400" : "bg-red-400"
                              }`}
                            />
                            <span className="min-w-0">
                              <span className="block text-[11.5px] font-semibold text-ink">
                                {t.name}
                              </span>
                              <span className="block text-[11px] leading-4 text-muted">
                                {t.note}
                              </span>
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </span>
              <span className="hidden truncate text-[11px] text-faint xl:block">
                Enter to send · Shift+Enter for a new line
              </span>
            </div>

            {streaming ? (
              <button
                type="button"
                onClick={onStop}
                title="Stop generating"
                className="flex h-9 items-center gap-2 rounded-lg border border-red-500/40 bg-red-500/10 px-3 text-sm font-semibold text-red-400 transition-colors hover:bg-red-500/20"
              >
                <Square size={14} fill="currentColor" /> Stop
              </button>
            ) : (
              <button
                type="button"
                onClick={submit}
                disabled={disabled || !value.trim()}
                title="Send message"
                aria-label="Send message"
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-white transition-colors hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-40"
              >
                <SendHorizonal size={16} />
              </button>
            )}
          </div>
        </div>

        <p className="mt-1.5 text-center text-[11px] text-faint">
          Ladora Nexus AI can make mistakes. Verify important information.
        </p>
      </div>
    </div>
  );
}
