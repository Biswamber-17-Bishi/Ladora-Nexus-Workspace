import { useState } from "react";
import {
  Bot,
  Check,
  Copy,
  Pencil,
  RefreshCw,
  ThumbsDown,
  ThumbsUp,
  Trash2,
} from "lucide-react";

import MarkdownContent from "./MarkdownContent";
import Button from "../ui/Button";

const iconBtn =
  "rounded-md p-1.5 text-faint transition-all hover:bg-surface-2 hover:text-ink opacity-50 group-hover:opacity-100 focus:opacity-100";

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
  onEdit,
  onRegenerate,
  onDelete,
  onFeedback,
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(message.text || "");
  const [copied, setCopied] = useState(false);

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

  // ---------- user message ----------
  if (isUser) {
    return (
      <div className="group flex flex-col items-end">
        {editing ? (
          <div className="w-full max-w-2xl rounded-2xl border border-accent/50 bg-surface-1 p-3">
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={Math.min(12, Math.max(3, draft.split("\n").length + 1))}
              className="w-full resize-none bg-transparent text-sm text-ink outline-none placeholder:text-faint"
              autoFocus
            />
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
            <MarkdownContent text={liveText} />
            <span className="mt-1 inline-block h-4 w-2 animate-pulse rounded-sm bg-accent" />
          </>
        ) : (
          <>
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
