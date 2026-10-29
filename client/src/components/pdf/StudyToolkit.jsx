import { useState } from "react";
import {
    Sparkles,
    BookOpen,
    HelpCircle,
    Briefcase,
    Layers,
    Copy,
    Download,
    RotateCw,
    Loader2,
} from "lucide-react";

import toast from "react-hot-toast";
import { exportStudyKit } from "../../utils/exportStudyKit";
import Button from "../ui/Button";

export default function StudyToolkit({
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
    const [activeTab, setActiveTab] = useState("summary");
    const [currentCard, setCurrentCard] = useState(0);
    const [showAnswer, setShowAnswer] = useState(false);

    const tabs = [
        {
            id: "summary",
            label: "Summary",
            icon: Sparkles,
        },
        {
            id: "notes",
            label: "Notes",
            icon: BookOpen,
        },
        {
            id: "mcq",
            label: "MCQs",
            icon: HelpCircle,
        },
        {
            id: "interview",
            label: "Interview",
            icon: Briefcase,
        },
        {
            id: "flashcards",
            label: "Flashcards",
            icon: Layers,
        },
    ];

    const copyText = async (text) => {
        try {
            await navigator.clipboard.writeText(text);
            toast.success("Copied successfully!");
        } catch {
            toast.error("Copy failed.");
        }
    };

    const renderContent = (
        data,
        loading,
        onGenerate,
        title
    ) => {
        if (loading) {
            return (
                <div className="flex justify-center py-10">
                    <Loader2
                        className="animate-spin text-cyan"
                        size={35}
                    />
                </div>
            );
        }

        if (!data) {
            return (
                <div className="text-center py-10">
                    <h3 className="text-xl font-semibold mb-2">
                        {title}
                    </h3>

                    <p className="text-muted mb-6">
                        Click below to generate AI content.
                    </p>

                    <Button
                        plain
                        size="sm"
                        onClick={onGenerate}
                    >
                        Generate
                    </Button>
                </div>
            );
        }

        return (
            <>
                <div className="flex flex-wrap justify-end gap-2 mb-4">

                    <Button
                        plain
                        size="sm"
                        onClick={onGenerate}
                        leftIcon={<RotateCw size={16} />}
                    >
                        Regenerate
                    </Button>

                    <Button
                        plain
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                            exportStudyKit({
                                fileName: "Ladora Nexus Study Kit",
                                summary,
                                notes,
                                mcqs,
                                interview,
                            })
                        }
                        leftIcon={<Download size={16} />}
                    >
                        Export
                    </Button>

                    <Button
                        plain
                        size="sm"
                        variant="secondary"
                        onClick={() => copyText(data)}
                        leftIcon={<Copy size={16} />}
                    >
                        Copy
                    </Button>

                </div>

                <div className="whitespace-pre-wrap leading-7 text-ink">
                    {data}
                </div>
            </>
        );
    };
    const renderFlashcards = () => {
        if (flashcardsLoading) {
            return (
                <div className="flex justify-center py-10">
                    <Loader2 className="animate-spin text-cyan" size={35} />
                </div>
            );
        }

        if (!flashcards) {
            return (
                <div className="text-center py-10">
                    <h3 className="text-xl font-semibold mb-2">
                        AI Flashcards
                    </h3>

                    <p className="text-muted mb-6">
                        Generate interactive flashcards from this PDF.
                    </p>

                    <Button
                        plain
                        size="sm"
                        onClick={onGenerateFlashcards}
                    >
                        Generate
                    </Button>
                </div>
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

        const card =
            cards[currentCard] || {
                question: "No Flashcards",
                answer: "",
            };

        return (
            <div>
                <div className="flex justify-between mb-4 text-sm text-muted">
                    <span>
                        Card {currentCard + 1} / {cards.length}
                    </span>

                    <Button
                        plain
                        size="sm"
                        variant="ghost"
                        onClick={() => copyText(flashcards)}
                        leftIcon={<Copy size={16} />}
                    >
                        Copy
                    </Button>
                </div>

                <div className="bg-surface-2 rounded-xl p-6 min-h-[220px] flex flex-col justify-center">
                    <h3 className="text-lg font-semibold text-cyan mb-4">
                        {card.question}
                    </h3>

                    {showAnswer ? (
                        <p className="leading-7 text-ink">
                            {card.answer}
                        </p>
                    ) : (
                        <Button
                            plain
                            size="sm"
                            onClick={() => setShowAnswer(true)}
                        >
                            Show Answer
                        </Button>
                    )}
                </div>

                <div className="flex items-center justify-between mt-6">

                    <Button
                        plain
                        size="sm"
                        variant="secondary"
                        disabled={currentCard === 0}
                        onClick={() => {
                            setCurrentCard((c) => c - 1);
                            setShowAnswer(false);
                        }}
                    >
                        ← Previous
                    </Button>

                    <span className="text-muted text-sm">
                        {currentCard + 1} / {cards.length}
                    </span>

                    <Button
                        plain
                        size="sm"
                        disabled={currentCard === cards.length - 1}
                        onClick={() => {
                            setCurrentCard((c) => c + 1);
                            setShowAnswer(false);
                        }}
                    >
                        Next →
                    </Button>

                </div>
            </div>
        );
    };

    return (
        <div className="rounded-card border border-line bg-surface-1 overflow-hidden">
            <div className="grid grid-cols-5 border-b border-line">
                {tabs.map((tab) => {
                    const Icon = tab.icon;

                    return (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            aria-pressed={activeTab === tab.id}
                            className={`flex flex-col items-center justify-center py-3 transition ${activeTab === tab.id
                                ? "bg-accent text-white"
                                : "hover:bg-surface-2 text-muted"
                                }`}
                        >
                            <Icon size={18} />
                            <span className="text-xs mt-1">
                                {tab.label}
                            </span>
                        </button>
                    );
                })}
            </div>

            <div className="p-5 min-h-[350px] overflow-y-auto max-h-[500px]">
                {activeTab === "summary" &&
                    renderContent(
                        summary,
                        summaryLoading,
                        onGenerateSummary,
                        "AI Summary"
                    )}

                {activeTab === "notes" &&
                    renderContent(
                        notes,
                        notesLoading,
                        onGenerateNotes,
                        "Study Notes"
                    )}

                {activeTab === "mcq" &&
                    renderContent(
                        mcqs,
                        mcqsLoading,
                        onGenerateMCQs,
                        "MCQ Generator"
                    )}

                {activeTab === "interview" &&
                    renderContent(
                        interview,
                        interviewLoading,
                        onGenerateInterview,
                        "Interview Questions"
                    )}

                {activeTab === "flashcards" &&
                    renderFlashcards()}
            </div>
        </div>
    );
}