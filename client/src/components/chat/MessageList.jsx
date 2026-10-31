import { useEffect, useRef } from "react";
import { Sparkles } from "lucide-react";

import MessageBubble from "./MessageBubble";
import MarkdownContent from "./MarkdownContent";
import ToolChips from "./ToolChips";

const SUGGESTIONS = [
  {
    title: "Explain a concept",
    prompt: "Explain how HTTP caching works, step by step, with examples.",
  },
  {
    title: "Write code",
    prompt: "Write a Python function that flattens a nested list.",
  },
  {
    title: "Debug an error",
    prompt: "Why does useEffect run twice in React Strict Mode, and how do I handle it?",
  },
  {
    title: "Plan & summarize",
    prompt: "Make a realistic 3-day study plan for my upcoming exams.",
  },
  {
    title: "Analyze data",
    prompt: "Explain how to find outliers in a dataset and when to remove them.",
  },
  {
    title: "Creative writing",
    prompt: "Write a short, punchy product description for a smart desk lamp.",
  },
];

function EmptyState({ onSuggest }) {
  return (
    <div className="mx-auto flex h-full max-w-3xl flex-col items-center justify-center px-4 text-center">
      <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-accent/40 bg-accent/10 text-lg font-extrabold tracking-tight text-accent">
        L+N
      </div>
      <h2 className="text-2xl font-bold text-ink">How can I help?</h2>
      <p className="mt-2 max-w-md text-sm leading-6 text-muted">
        Ask anything — explanations, code, writing, research and data analysis,
        with your conversation history kept automatically.
      </p>

      <div className="mt-8 grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
        {SUGGESTIONS.map((s) => (
          <button
            key={s.title}
            type="button"
            onClick={() => onSuggest(s.prompt)}
            className="rounded-xl border border-line bg-surface-1 p-3.5 text-left transition-colors hover:border-accent/50 hover:bg-surface-2"
          >
            <span className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Sparkles size={14} className="text-cyan" />
              {s.title}
            </span>
            <span className="mt-1 block text-xs leading-5 text-muted">{s.prompt}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export default function MessageList({
  messages,
  streaming,
  liveText,
  liveToolEvents,
  onSuggest,
  onEdit,
  onRegenerate,
  onDelete,
  onFeedback,
}) {
  const scrollRef = useRef(null);
  const stickToBottom = useRef(true);

  // Auto-scroll while streaming / on new messages — but only when the user
  // is already near the bottom (never yank them away from older content).
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (stickToBottom.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages.length, liveText]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 140;
  };

  const last = messages[messages.length - 1];
  const lastIsPending = last?.status === "streaming";

  if (messages.length === 0 && !streaming) {
    return (
      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        <EmptyState onSuggest={onSuggest} />
      </div>
    );
  }

  return (
    <div ref={scrollRef} onScroll={onScroll} className="flex-1 overflow-y-auto px-4 py-6">
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        {messages.map((m) => (
          <MessageBubble
            key={m.msgId}
            message={m}
            streaming={streaming && m.status === "streaming"}
            liveText={liveText}
            liveToolEvents={liveToolEvents}
            onEdit={onEdit}
            onRegenerate={onRegenerate}
            onDelete={onDelete}
            onFeedback={onFeedback}
          />
        ))}

        {streaming && !lastIsPending && (
          <div className="group flex gap-3">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-accent/30 bg-accent/10 text-accent">
              <span className="text-[11px] font-bold">LN</span>
            </div>
            <div className="min-w-0 flex-1">
              <ToolChips events={liveToolEvents} />
              <MarkdownContent text={liveText} />
              <span className="mt-1 inline-block h-4 w-2 animate-pulse rounded-sm bg-accent" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
