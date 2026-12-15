/* eslint-disable react-hooks/set-state-in-effect -- the conversation intentionally resets when the active dataset changes. */
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  CheckCircle2,
  CornerDownLeft,
  Database,
  Loader2,
  Send,
  ShieldCheck,
  Sparkles,
  User,
  Wand2,
  X,
} from "lucide-react";

import Button from "../ui/Button";
import Panel from "../shared/Panel";
import LaddloTeddy from "../assistant/LaddloTeddy";
import {
  applyCleaning,
  chatWithLaddlo,
} from "../../services/laddloService";
import { fieldAreaClass } from "../../styles/fieldClasses";
import { Badge, ErrorNote, SuccessNote } from "./ui";
import { formatNumber } from "./formatters";

const QUICK_PROMPTS = [
  "Summarise the most important data-quality problems.",
  "Which columns look like IDs and why?",
  "What are the strongest relationships between numeric columns?",
  "Suggest a cleaning workflow for this dataset.",
  "Which rows or columns look anomalous?",
  "Is this dataset ready for machine learning?",
];

const id = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

export default function AssistantStudio({ dataset, onChanged }) {
  const endRef = useRef(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [pendingInstruction, setPendingInstruction] = useState("");
  const [applying, setApplying] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setMessages([
      {
        id: id(),
        role: "laddlo",
        text:
          "Hi — I'm Laddlo. I can explain this dataset, answer questions with computed values, and prepare cleaning steps for your approval. I never run code and I never change data without confirmation.",
      },
    ]);
    setPendingInstruction("");
    setNotice("");
    setError("");
  }, [dataset?.id]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, sending]);

  const send = async (override) => {
    const question = String(override ?? input).trim();

    if (!question || sending) return;

    const history = messages.map((message) => ({
      role: message.role === "user" ? "user" : "assistant",
      text: message.text,
    }));

    setMessages((current) => [
      ...current,
      { id: id(), role: "user", text: question },
    ]);
    setInput("");
    setSending(true);
    setError("");
    setNotice("");

    try {
      const data = await chatWithLaddlo(dataset.id, question, history);
      setMessages((current) => [
        ...current,
        {
          id: id(),
          role: "laddlo",
          text: data.answer || "I could not produce an answer for that.",
          suggestion: data.suggestedInstruction || "",
          computed: data.computed,
          source: data.source,
        },
      ]);
    } catch (chatError) {
      setError(chatError.message || "Laddlo could not answer.");
      setMessages((current) => [
        ...current,
        {
          id: id(),
          role: "laddlo",
          text: "I couldn't reach the analysis service. Check that it is running, then try again.",
          failed: true,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const apply = async () => {
    if (!pendingInstruction) return;

    const confirmed = window.confirm(
      `Apply this cleaning step?\n\n“${pendingInstruction}”\n\nLaddlo will validate the operations and a snapshot is saved for undo.`
    );

    if (!confirmed) return;

    setApplying(true);
    setError("");

    try {
      const data = await applyCleaning(dataset.id, {
        instruction: pendingInstruction,
      });
      toast.success("Suggested step applied.");
      setNotice(`Applied: ${pendingInstruction}`);
      setMessages((current) => [
        ...current,
        {
          id: id(),
          role: "laddlo",
          text: `Done — I applied the approved step. The dataset is now ${formatNumber(data.after?.rows)} rows × ${data.after?.columns} columns. You can undo it from the Workflow tab.`,
        },
      ]);
      setPendingInstruction("");
      onChanged?.(data.dataset);
    } catch (applyError) {
      setError(applyError.message || "Could not apply the suggestion.");
    } finally {
      setApplying(false);
    }
  };

  if (!dataset) return null;

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
      <Panel
        icon={LaddloTeddy}
        eyebrow="Laddlo assistant"
        title="Dataset-aware chat"
        description="Answers are grounded in pandas results from this dataset. Suggestions become actions only after you confirm."
        actions={
          <Button
            plain
            size="sm"
            variant="ghost"
            onClick={() => setMessages((current) => current.slice(0, 1))}
            disabled={sending}
          >
            Clear chat
          </Button>
        }
      >
        <div className="mb-3 flex items-start gap-2 rounded-xl border border-emerald-400/25 bg-emerald-400/10 p-3 text-[11px] leading-5 text-emerald-100">
          <ShieldCheck size={14} className="mt-0.5 shrink-0" />
          <span>
            Laddlo never executes arbitrary AI code. Numbers come from computed services; destructive steps require
            explicit confirmation and are snapshotted for undo.
          </span>
        </div>

        <ol className="mb-4 max-h-[440px] space-y-4 overflow-y-auto rounded-xl border border-line bg-bg-deep/40 p-3.5">
          {messages.map((message) => (
            <li key={message.id} className={`flex gap-3 ${message.role === "user" ? "flex-row-reverse" : ""}`}>
              <span
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                  message.role === "user"
                    ? "bg-surface-2 text-muted"
                    : "bg-[var(--module-soft)] text-[var(--module-text)]"
                }`}
              >
                {message.role === "user" ? <User size={15} /> : <LaddloTeddy size={19} />}
              </span>

              <div className={`min-w-0 max-w-[85%] ${message.role === "user" ? "text-right" : ""}`}>
                <div
                  className={`rounded-2xl border p-3 text-sm leading-6 ${
                    message.role === "user"
                      ? "border-line bg-surface-2 text-ink"
                      : message.failed
                        ? "border-rose-400/25 bg-rose-400/10 text-rose-100"
                        : "border-line bg-surface-1 text-muted"
                  }`}
                >
                  <p className="whitespace-pre-wrap break-words">{message.text}</p>

                  {message.computed?.answer && (
                    <p className="mt-2 rounded-lg bg-surface-2 px-2 py-1.5 text-xs text-ink">
                      <span className="font-semibold">Computed:</span> {message.computed.answer}
                    </p>
                  )}

                  {message.suggestion && (
                    <div className="mt-3 rounded-xl border border-[var(--module-ring)] bg-[var(--module-soft)] p-2.5 text-left">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-faint">Suggested action</p>
                      <p className="mt-1 text-xs text-ink">{message.suggestion}</p>
                      <Button
                        plain
                        size="sm"
                        variant="secondary"
                        className="mt-2"
                        onClick={() => setPendingInstruction(message.suggestion)}
                      >
                        <Wand2 size={13} /> Review & apply
                      </Button>
                    </div>
                  )}
                </div>

                <div className={`mt-1 flex flex-wrap gap-1.5 text-[10px] text-faint ${message.role === "user" ? "justify-end" : ""}`}>
                  {message.source && <Badge tone={message.source.includes("ai") ? "info" : "neutral"}>{message.source}</Badge>}
                  {message.computed?.type && <Badge>{message.computed.type}</Badge>}
                </div>
              </div>
            </li>
          ))}

          {sending && (
            <li className="flex items-center gap-2 pl-11 text-xs text-muted">
              <Loader2 size={14} className="animate-spin" /> Laddlo is computing an answer…
            </li>
          )}
          <li ref={endRef} />
        </ol>

        {pendingInstruction && (
          <div className="mb-3 rounded-xl border border-[var(--module-ring)] bg-[var(--module-soft)] p-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-faint">Pending action</p>
                <p className="mt-1 text-sm text-ink">{pendingInstruction}</p>
              </div>
              <button
                type="button"
                className="rounded-lg p-1 text-muted hover:bg-surface-2 hover:text-ink"
                onClick={() => setPendingInstruction("")}
                aria-label="Cancel pending action"
              >
                <X size={15} />
              </button>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button size="sm" onClick={apply} loading={applying} disabled={applying}>
                <CheckCircle2 size={14} /> Confirm and apply
              </Button>
              <Button plain size="sm" variant="ghost" onClick={() => setPendingInstruction("")} disabled={applying}>
                Cancel
              </Button>
            </div>
          </div>
        )}

        {error && <div className="mb-3"><ErrorNote>{error}</ErrorNote></div>}
        {notice && <div className="mb-3"><SuccessNote>{notice}</SuccessNote></div>}

        <form
          className="flex items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            send();
          }}
        >
          <textarea
            className={`${fieldAreaClass} min-h-[52px] flex-1`}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                send();
              }
            }}
            placeholder="Ask about quality, columns, trends, outliers, ML readiness…"
            rows={2}
            disabled={sending}
          />
          <Button type="submit" onClick={() => send()} loading={sending} disabled={sending || !input.trim()}>
            <Send size={15} /> Send
          </Button>
        </form>
        <p className="mt-1 flex items-center gap-1 text-[10px] text-faint">
          <CornerDownLeft size={11} /> Enter sends · Shift+Enter adds a line
        </p>
      </Panel>

      <div className="space-y-5">
        <Panel icon={Sparkles} eyebrow="Try asking" title="Quick questions">
          <ul className="space-y-2">
            {QUICK_PROMPTS.map((prompt) => (
              <li key={prompt}>
                <button
                  type="button"
                  onClick={() => send(prompt)}
                  disabled={sending}
                  className="w-full rounded-xl border border-line bg-surface-1 p-2.5 text-left text-xs leading-5 text-muted transition-colors hover:bg-surface-2 hover:text-ink disabled:opacity-60"
                >
                  {prompt}
                </button>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel icon={Database} eyebrow="Dataset context" title={dataset.originalName}>
          <dl className="space-y-2 text-xs">
            {[
              ["Rows", formatNumber(dataset.rows)],
              ["Columns", formatNumber(dataset.columns)],
              ["Quality", `${dataset.profile?.qualityScore ?? "—"}/100`],
              ["Missing cells", formatNumber(dataset.profile?.missingTotal ?? 0)],
              ["Cleaning steps", formatNumber(dataset.history?.length ?? 0)],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-2">
                <dt className="text-faint">{label}</dt>
                <dd className="text-ink">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-[11px] leading-4 text-faint">
            Only this dataset is visible in this conversation. Datasets belonging to other users are never included.
          </p>
        </Panel>
      </div>
    </div>
  );
}
