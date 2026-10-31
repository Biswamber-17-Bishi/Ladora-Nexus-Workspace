import { useEffect, useRef } from "react";
import { Paperclip, SendHorizonal, Square } from "lucide-react";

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

          <div className="flex items-center justify-between gap-2 px-3 pb-2.5 pt-1">
            <div className="flex items-center gap-2 min-w-0">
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
              <span className="hidden truncate text-[11px] text-faint sm:block">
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
