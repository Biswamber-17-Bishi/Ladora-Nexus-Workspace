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
                        className="animate-spin text-cyan-400"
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

                    <p className="text-gray-400 mb-6">
                        Click below to generate AI content.
                    </p>

                    <button
                        onClick={onGenerate}
                        className="bg-cyan-600 hover:bg-cyan-700 px-5 py-2 rounded-lg"
                    >
                        Generate
                    </button>
                </div>
            );
        }

        return (
            <>
                <div className="flex flex-wrap justify-end gap-2 mb-4">

                    <button
                        onClick={onGenerate}
                        className="flex items-center gap-2 bg-cyan-600 hover:bg-cyan-700 px-3 py-2 rounded-lg"
                    >
                        <RotateCw size={16} />
                        Regenerate
                    </button>

                    <button
                        onClick={() =>
                            exportStudyKit({
                                fileName: "Ladora Nexus Study Kit",
                                summary,
                                notes,
                                mcqs,
                                interview,
                            })
                        }
                        className="flex items-center gap-2 bg-green-600 hover:bg-green-700 px-3 py-2 rounded-lg"
                    >
                        <Download size={16} />
                        Export
                    </button>

                    <button
                        onClick={() => copyText(data)}
                        className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 px-3 py-2 rounded-lg"
                    >
                        <Copy size={16} />
                        Copy
                    </button>

                </div>

                <div className="whitespace-pre-wrap leading-7 text-gray-200">
                    {data}
                </div>
            </>
        );
    };
    const renderFlashcards = () => {
        if (flashcardsLoading) {
            return (
                <div className="flex justify-center py-10">
                    <Loader2 className="animate-spin text-cyan-400" size={35} />
                </div>
            );
        }

        if (!flashcards) {
            return (
                <div className="text-center py-10">
                    <h3 className="text-xl font-semibold mb-2">
                        AI Flashcards
                    </h3>

                    <p className="text-gray-400 mb-6">
                        Generate interactive flashcards from this PDF.
                    </p>

                    <button
                        onClick={onGenerateFlashcards}
                        className="bg-cyan-600 hover:bg-cyan-700 px-5 py-2 rounded-lg"
                    >
                        Generate
                    </button>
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
                <div className="flex justify-between mb-4 text-sm text-gray-400">
                    <span>
                        Card {currentCard + 1} / {cards.length}
                    </span>

                    <button
                        onClick={() => copyText(flashcards)}
                        className="flex items-center gap-2"
                    >
                        <Copy size={16} />
                        Copy
                    </button>
                </div>

                <div className="bg-slate-800 rounded-xl p-6 min-h-[220px] flex flex-col justify-center">
                    <h3 className="text-lg font-semibold text-cyan-400 mb-4">
                        {card.question}
                    </h3>

                    {showAnswer ? (
                        <p className="leading-7 text-gray-200">
                            {card.answer}
                        </p>
                    ) : (
                        <button
                            onClick={() => setShowAnswer(true)}
                            className="bg-cyan-600 hover:bg-cyan-700 px-5 py-2 rounded-lg w-fit"
                        >
                            Show Answer
                        </button>
                    )}
                </div>

                <div className="flex items-center justify-between mt-6">

                    <button
                        disabled={currentCard === 0}
                        onClick={() => {
                            setCurrentCard((c) => c - 1);
                            setShowAnswer(false);
                        }}
                        className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40"
                    >
                        ← Previous
                    </button>

                    <span className="text-gray-400 text-sm">
                        {currentCard + 1} / {cards.length}
                    </span>

                    <button
                        disabled={currentCard === cards.length - 1}
                        onClick={() => {
                            setCurrentCard((c) => c + 1);
                            setShowAnswer(false);
                        }}
                        className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-700 disabled:opacity-40"
                    >
                        Next →
                    </button>

                </div>
            </div>
        );
    };

    return (
        <div className="bg-slate-900 border border-slate-700 rounded-xl overflow-hidden">
            <div className="grid grid-cols-5 border-b border-slate-700">
                {tabs.map((tab) => {
                    const Icon = tab.icon;

                    return (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`flex flex-col items-center justify-center py-3 transition ${activeTab === tab.id
                                ? "bg-cyan-600 text-white"
                                : "hover:bg-slate-800 text-gray-300"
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