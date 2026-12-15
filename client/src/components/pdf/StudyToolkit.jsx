import { useState } from "react";
import {
  Sparkles,
  Copy,
  Download,
  RotateCw,
  Loader2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import toast from "react-hot-toast";

import { exportStudyKit } from "../../utils/exportStudyKit";
import Button from "../ui/Button";

/**
 * Study-kit content for the AI copilot panel.
 * The tab switcher lives in PDFChat, so this renders only the active view.
 */
export default function StudyToolkit({
  tab = "summary",

  summary,
  notes,
  mcqs,
  interview,
  flashcards,

  summaryLoading,
  notesLoading,
  mcqsLoading,
  interviewLoading,
  flashcardsLoading,

  onGenerateSummary,
  onGenerateNotes,
  onGenerateMCQs,
  onGenerateInterview,
  onGenerateFlashcards,
}) {
  const [currentCard, setCurrentCard] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);

  const copyText = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Copied successfully!");
    } catch {
      toast.error("Copy failed.");
    }
  };

  const renderEmpty = (title, description, onGenerate) => (
    <div className="flex flex-col items-center justify-center px-2 py-10 text-center">
      <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface-2 text-cyan">
        <Sparkles size={18} aria-hidden="true" />
      </span>

      <h3 className="text-sm font-semibold text-ink">
        {title}
      </h3>

      <p className="mt-1 max-w-[240px] text-xs leading-5 text-faint">
        {description}
      </p>

      <Button
        plain
        size="sm"
        onClick={onGenerate}
        className="mt-4"
      >
        Generate
      </Button>
    </div>
  );

  const renderContent = (
    data,
    loading,
    onGenerate,
    title,
    description
  ) => {
    if (loading) {
      return (
        <div className="flex justify-center py-12">
          <Loader2
            size={28}
            aria-hidden="true"
            className="animate-spin text-cyan"
          />
          <span className="sr-only">Generating {title}…</span>
        </div>
      );
    }

    if (!data) {
      return renderEmpty(title, description, onGenerate);
    }

    return (
      <div>
        <div className="mb-3 flex flex-wrap justify-end gap-1.5">
          <Button
            plain
            size="sm"
            variant="ghost"
            onClick={onGenerate}
            leftIcon={<RotateCw size={14} />}
          >
            Regenerate
          </Button>

          <Button
            plain
            size="sm"
            variant="ghost"
            onClick={() =>
              exportStudyKit({
                fileName: "Ladora Nexus Study Kit",
                summary,
                notes,
                mcqs,
                interview,
              })
            }
            leftIcon={<Download size={14} />}
          >
            Export
          </Button>

          <Button
            plain
            size="sm"
            variant="ghost"
            onClick={() => copyText(data)}
            leftIcon={<Copy size={14} />}
          >
            Copy
          </Button>
        </div>

        <div className="rounded-xl border border-line bg-surface-2/40 p-4">
          <div className="whitespace-pre-wrap break-words text-[13px] leading-7 text-ink">
            {data}
          </div>
        </div>
      </div>
    );
  };

  const renderFlashcards = () => {
    if (flashcardsLoading) {
      return (
        <div className="flex justify-center py-12">
          <Loader2
            size={28}
            aria-hidden="true"
            className="animate-spin text-cyan"
          />
          <span className="sr-only">Generating flashcards…</span>
        </div>
      );
    }

    if (!flashcards) {
      return renderEmpty(
        "AI Flashcards",
        "Generate interactive question-and-answer cards from this PDF.",
        onGenerateFlashcards
      );
    }

    const cards = flashcards
      .split(/\n\s*\n/)
      .filter(Boolean)
      .map((card) => {
        const q = card.match(/Q:\s*(.*)/i);
        const a = card.match(/A:\s*([\s\S]*)/i);

        return {
          question: q ? q[1].trim() : "Question",
          answer: a ? a[1].trim() : "Answer",
        };
      });

    const card = cards[currentCard] || {
      question: "No flashcards",
      answer: "",
    };

    return (
      <div>
        <div className="mb-3 flex items-center justify-between text-xs text-muted">
          <span>
            Card {currentCard + 1} of {cards.length}
          </span>

          <Button
            plain
            size="sm"
            variant="ghost"
            onClick={() => copyText(flashcards)}
            leftIcon={<Copy size={14} />}
          >
            Copy
          </Button>
        </div>

        <div className="flex min-h-[200px] flex-col justify-center rounded-xl border border-line bg-surface-2/40 p-5">
          <h3 className="mb-3 break-words text-sm font-semibold leading-6 text-cyan">
            {card.question}
          </h3>

          {showAnswer ? (
            <p className="whitespace-pre-wrap break-words text-[13px] leading-6 text-ink">
              {card.answer}
            </p>
          ) : (
            <Button
              plain
              size="sm"
              onClick={() => setShowAnswer(true)}
              className="self-start"
            >
              Show answer
            </Button>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          <Button
            plain
            size="icon"
            variant="secondary"
            disabled={currentCard === 0}
            onClick={() => {
              setCurrentCard((c) => c - 1);
              setShowAnswer(false);
            }}
            aria-label="Previous card"
          >
            <ChevronLeft size={16} aria-hidden="true" />
          </Button>

          <span className="text-xs tabular-nums text-muted">
            {currentCard + 1} / {cards.length}
          </span>

          <Button
            plain
            size="icon"
            variant="secondary"
            disabled={currentCard === cards.length - 1}
            onClick={() => {
              setCurrentCard((c) => c + 1);
              setShowAnswer(false);
            }}
            aria-label="Next card"
          >
            <ChevronRight size={16} aria-hidden="true" />
          </Button>
        </div>
      </div>
    );
  };

  return (
    <div className="p-4">
      {tab === "summary" &&
        renderContent(
          summary,
          summaryLoading,
          onGenerateSummary,
          "AI summary",
          "Generate a concise overview of this document."
        )}

      {tab === "notes" &&
        renderContent(
          notes,
          notesLoading,
          onGenerateNotes,
          "Study notes",
          "Turn this PDF into structured revision notes."
        )}

      {tab === "mcq" &&
        renderContent(
          mcqs,
          mcqsLoading,
          onGenerateMCQs,
          "MCQ generator",
          "Create practice questions with answers from this PDF."
        )}

      {tab === "interview" &&
        renderContent(
          interview,
          interviewLoading,
          onGenerateInterview,
          "Interview questions",
          "Prepare likely questions based on this document."
        )}

      {tab === "flashcards" && renderFlashcards()}
    </div>
  );
}
