import { useEffect, useRef } from "react";
import { Sparkles } from "lucide-react";

const SUGGESTIONS = [
  "What is this document about?",
  "Summarize the key points.",
  "Explain the conclusion.",
];

export default function PDFChatWindow({
  messages = [],
  loading = false,
  disabled = false,
  onSuggestion,
}) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
  }, [messages, loading]);

  if (messages.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center px-2 py-6 text-center">
        <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-line bg-surface-2 text-cyan">
          <Sparkles size={20} aria-hidden="true" />
        </span>

        <p className="text-sm font-semibold text-ink">
          Ask this document anything
        </p>

        <p className="mt-1 max-w-[260px] text-xs leading-5 text-faint">
          {disabled
            ? "Select a document first to start a conversation."
            : "Answers stay grounded in the PDF you have open."}
        </p>

        <div className="mt-4 flex w-full flex-col gap-1.5">
          {SUGGESTIONS.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => onSuggestion?.(suggestion)}
              disabled={disabled}
              className="rounded-lg border border-line bg-surface-2/60 px-3 py-2 text-left text-xs text-muted outline-none transition-colors hover:border-accent/50 hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/60 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {suggestion}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      role="log"
      aria-live="polite"
      aria-label="Conversation"
      className="h-full space-y-4 overflow-y-auto overscroll-contain pr-1"
    >
      {messages.map((msg, index) => {
        const isUser = msg.role === "user";

        return (
          <div
            key={index}
            className={`flex ${isUser ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 ${
                isUser
                  ? "rounded-br-md bg-accent text-white"
                  : "rounded-bl-md border border-line bg-surface-2 text-ink"
              }`}
            >
              <div
                className={`mb-1 text-[10px] font-semibold uppercase tracking-wide ${
                  isUser ? "text-white/70" : "text-faint"
                }`}
              >
                {isUser ? "You" : "Ladora AI"}
              </div>

              <div className="whitespace-pre-wrap break-words text-[13px] leading-6">
                {msg.text}
              </div>
            </div>
          </div>
        );
      })}

      {loading && (
        <div className="flex justify-start">
          <div className="rounded-2xl rounded-bl-md border border-line bg-surface-2 px-3.5 py-2.5">
            <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-faint">
              Ladora AI
            </div>

            <div className="flex items-center gap-1.5 py-1">
              <span className="sr-only">Assistant is typing…</span>

              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 animate-bounce rounded-full bg-accent"
              />
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 animate-bounce rounded-full bg-accent"
                style={{ animationDelay: "0.2s" }}
              />
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 animate-bounce rounded-full bg-accent"
                style={{ animationDelay: "0.4s" }}
              />
            </div>
          </div>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
}
