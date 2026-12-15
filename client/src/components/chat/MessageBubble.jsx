import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  Bot,
  Check,
  Copy,
  Pause,
  Paperclip,
  Pencil,
  Play,
  RefreshCw,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";

import MarkdownContent from "./MarkdownContent";
import ToolChips from "./ToolChips";
import Button from "../ui/Button";
import { resolveAttachmentSrc } from "../../services/chatService";
import { formatBytes } from "../../utils/format";
import {
  getTTSSnapshot,
  pauseTTS,
  resumeTTS,
  speakText,
  stopTTS,
  subscribeTTS,
  ttsSupported,
} from "./speech";

const iconBtn =
  "rounded-md p-1.5 text-faint transition-colors hover:bg-surface-2 hover:text-ink opacity-50 group-hover:opacity-100 focus:opacity-100";

const ActionButton = ({ label, active, danger, onClick, children }) => (
  <button
    type="button"
    title={label}
    aria-label={label}
    onClick={onClick}
    className={`${iconBtn} ${active ? "text-accent opacity-100" : ""} ${
      danger ? "hover:text-red-400" : ""
    }`}
  >
    {children}
  </button>
);

export default function MessageBubble({
  message,
  streaming = false,
  liveText = "",
  liveToolEvents,
  onEdit,
  onRegenerate,
  onDelete,
  onFeedback,
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(message.text || "");
  const [copied, setCopied] = useState(false);

  // Read-aloud state shared across bubbles (single speaker at a time)
  const tts = useSyncExternalStore(subscribeTTS, getTTSSnapshot);
  const ttsRef = useRef(tts);
  useEffect(() => {
    ttsRef.current = tts;
  });
  // If this message is unmounted while speaking (chat switch / delete), stop.
  useEffect(
    () => () => {
      if (ttsRef.current.source === message.msgId) stopTTS();
    },
    [message.msgId]
  );
  const speaking = tts.source === message.msgId && tts.state !== "idle";

  const isUser = message.role === "user";
  const failed = !streaming && message.status === "failed";
  const stopped = !streaming && message.status === "stopped";
  // Optimistic messages (not persisted server-side yet) must not offer
  // operations the API would reject with 400/404.
  const isLocal = String(message.msgId || "").startsWith("local-");

  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(message.text || "");
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard unavailable */
    }
  };

  const saveEdit = async () => {
    const text = draft.trim();
    if (!text || text === message.text) {
      setEditing(false);
      setDraft(message.text || "");
      return;
    }
    try {
      await onEdit?.(message.msgId, text);
      setEditing(false);
    } catch {
      /* parent shows the error; keep editor open */
    }
  };

  const renderAttachments = (atts) => {
    if (!atts?.length) return null;
    return (
      <div className="mb-2 flex flex-wrap gap-2">
        {atts.map((a, i) => {
          const src = resolveAttachmentSrc(a.url);
          const isImg = (a.mimetype || "").startsWith("image/");
          if (isImg && a.status !== "failed") {
            return (
              <a
                key={i}
                href={src}
                target="_blank"
                rel="noopener noreferrer"
                title={a.filename}
                className="block"
              >
                <img
                  src={src}
                  alt={a.filename}
                  loading="lazy"
                  className="h-20 w-20 rounded-lg border border-line object-cover transition-opacity hover:opacity-80"
                />
              </a>
            );
          }
          return (
            <a
              key={i}
              href={src}
              target="_blank"
              rel="noopener noreferrer"
              title={a.filename}
              className="flex max-w-[14rem] items-center gap-2 rounded-lg border border-line bg-bg-deep/60 px-2.5 py-1.5 text-xs transition-colors hover:border-accent/40"
            >
              <Paperclip size={12} className="shrink-0 text-cyan" />
              <span className="truncate text-ink">{a.filename}</span>
              <span className="shrink-0 text-faint">{formatBytes(a.size)}</span>
            </a>
          );
        })}
      </div>
    );
  };

  // ---------- user message ----------
  if (isUser) {
    return (
      <div className="group flex flex-col items-end">
        {editing ? (
          <div className="w-full max-w-2xl rounded-2xl border border-accent/50 bg-surface-1 p-3">
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault();
                  if (draft.trim()) saveEdit();
                }
              }}
              rows={Math.min(12, Math.max(3, draft.split("\n").length + 1))}
              className="w-full resize-none bg-transparent text-sm text-ink outline-none placeholder:text-faint"
              autoFocus
            />
            <p className="mt-1 text-[11px] text-faint">
              Enter saves &amp; regenerates · Shift+Enter for a new line
            </p>
            <div className="mt-2 flex items-center justify-end gap-2">
              <Button
                size="sm"
                variant="ghost"
                plain
                onClick={() => {
                  setEditing(false);
                  setDraft(message.text || "");
                }}
              >
                Cancel
              </Button>
              <Button size="sm" variant="primary" plain onClick={saveEdit} disabled={!draft.trim()}>
                Save & regenerate
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md border border-line bg-surface-2 px-4 py-2.5 text-[15px] leading-7 text-ink">
              {renderAttachments(message.attachments)}
              {message.text}
            </div>
            {!isLocal && (
              <div className="mt-1 flex items-center gap-0.5">
              <ActionButton label={copied ? "Copied" : "Copy message"} onClick={copyText}>
                {copied ? <Check size={14} /> : <Copy size={14} />}
              </ActionButton>
              <ActionButton
                label="Edit message"
                onClick={() => {
                  setDraft(message.text || "");
                  setEditing(true);
                }}
              >
                <Pencil size={14} />
              </ActionButton>
              <ActionButton label="Delete message" danger onClick={() => onDelete?.(message.msgId)}>
                <Trash2 size={14} />
              </ActionButton>
              </div>
            )}
          </>
        )}
      </div>
    );
  }

  // ---------- assistant message ----------
  return (
    <div className="group flex gap-3">
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-accent/30 bg-accent/10 text-accent">
        <Bot size={16} />
      </div>

      <div className="min-w-0 flex-1">
        {streaming ? (
          <>
            <ToolChips events={liveToolEvents} />
            <MarkdownContent text={liveText} />
            <span className="mt-1 inline-block h-4 w-2 animate-pulse rounded-sm bg-accent" />
          </>
        ) : (
          <>
            <ToolChips events={message.toolEvents} />
            {renderAttachments(message.attachments)}
            {message.text ? (
              <MarkdownContent text={message.text} />
            ) : failed || stopped ? null : (
              <span className="text-sm italic text-faint">(empty response)</span>
            )}

            {failed && (
              <div className="mt-2 flex flex-wrap items-center gap-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                <span>The response could not be generated.</span>
                <Button
                  size="sm"
                  variant="secondary"
                  plain
                  className="h-7 px-2 text-xs"
                  onClick={() => onRegenerate?.(message.msgId)}
                >
                  Retry
                </Button>
              </div>
            )}

            {stopped && (
              <div className="mt-2 flex items-center gap-2 text-xs text-faint">
                <span className="rounded border border-line bg-surface-2 px-2 py-0.5">Stopped</span>
                {!isLocal && <span>Use Regenerate below to retry.</span>}
              </div>
            )}
          </>
        )}

        {!streaming && !failed && !isLocal && (
          <div className="mt-1.5 flex items-center gap-0.5">
            <ActionButton label={copied ? "Copied" : "Copy response"} onClick={copyText}>
              {copied ? <Check size={14} /> : <Copy size={14} />}
            </ActionButton>
            {ttsSupported() &&
              (speaking ? (
                <>
                  <ActionButton
                    label={tts.state === "paused" ? "Resume reading" : "Pause reading"}
                    active
                    onClick={() =>
                      tts.state === "paused" ? resumeTTS() : pauseTTS()
                    }
                  >
                    {tts.state === "paused" ? <Play size={14} /> : <Pause size={14} />}
                  </ActionButton>
                  <ActionButton label="Stop reading" danger onClick={stopTTS}>
                    <VolumeX size={14} />
                  </ActionButton>
                </>
              ) : (
                <ActionButton
                  label="Read aloud"
                  onClick={() => speakText(message.text, message.msgId)}
                >
                  <Volume2 size={14} />
                </ActionButton>
              ))}
            <ActionButton
              label="Good response"
              active={message.feedback === "up"}
              onClick={() => onFeedback?.(message.msgId, message.feedback === "up" ? null : "up")}
            >
              <ThumbsUp size={14} />
            </ActionButton>
            <ActionButton
              label="Bad response"
              active={message.feedback === "down"}
              onClick={() => onFeedback?.(message.msgId, message.feedback === "down" ? null : "down")}
            >
              <ThumbsDown size={14} />
            </ActionButton>
            <ActionButton label="Regenerate response" onClick={() => onRegenerate?.(message.msgId)}>
              <RefreshCw size={14} />
            </ActionButton>
            <ActionButton label="Delete message" danger onClick={() => onDelete?.(message.msgId)}>
              <Trash2 size={14} />
            </ActionButton>
          </div>
        )}
      </div>
    </div>
  );
}
