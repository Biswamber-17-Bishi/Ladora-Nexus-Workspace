import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  BookOpen,
  Briefcase,
  FileText,
  HelpCircle,
  Layers,
  MessagesSquare,
  Sparkles,
} from "lucide-react";

import pdfService from "../../services/pdfService";

import PageHeader from "../../components/shared/PageHeader";
import ModuleShell from "../../components/shared/ModuleShell";
import LanguageSelect from "../../components/shared/LanguageSelect";
import PDFSidebar from "../../components/pdf/PDFSidebar";
import PDFViewer from "../../components/pdf/PDFViewer";
import PDFChatWindow from "../../components/pdf/PDFChatWindow";
import PDFChatInput from "../../components/pdf/PDFChatInput";
import StudyToolkit from "../../components/pdf/StudyToolkit";

const PANEL_TABS = [
  { id: "chat", label: "Chat", icon: MessagesSquare },
  { id: "summary", label: "Summary", icon: Sparkles },
  { id: "notes", label: "Notes", icon: BookOpen },
  { id: "mcq", label: "MCQs", icon: HelpCircle },
  { id: "interview", label: "Interview", icon: Briefcase },
  { id: "flashcards", label: "Cards", icon: Layers },
];

export default function PDFChat() {
  const [pdfs, setPdfs] = useState([]);
  const [selectedPDF, setSelectedPDF] = useState(null);

  const [messages, setMessages] = useState([]);
  const [summary, setSummary] = useState("");
  const [summaryLoading, setSummaryLoading] = useState(false);

  const [notes, setNotes] = useState("");
  const [mcqs, setMcqs] = useState("");
  const [interview, setInterview] = useState("");
  const [flashcards, setFlashcards] = useState("");

  const [notesLoading, setNotesLoading] = useState(false);
  const [mcqsLoading, setMcqsLoading] = useState(false);
  const [interviewLoading, setInterviewLoading] = useState(false);
  const [flashcardsLoading, setFlashcardsLoading] = useState(false);

  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [chatLoading, setChatLoading] = useState(false);

  const [panelTab, setPanelTab] = useState("chat");

  const fetchPDFs = useCallback(async () => {
    try {
      setLoading(true);

      const res = await pdfService.getAllPDFs();

      const list = res.pdfs || [];

      setPdfs(list);

      // Keep the current selection if there is one, otherwise pick the first.
      setSelectedPDF((prev) => prev ?? list[0] ?? null);
    } catch (error) {
      console.error(error);
      toast.error("Failed to load PDFs.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPDFs();
  }, [fetchPDFs]);

  const handleUpload = async (e) => {
    const input = e.target;
    const file = input.files[0];

    if (!file) return;

    try {
      setUploading(true);

      const res = await pdfService.uploadPDF(file);

      await fetchPDFs();

      setSelectedPDF(res.pdf);
      setMessages([]);
      setSummary("");
      setNotes("");
      setMcqs("");
      setInterview("");
      setFlashcards("");

      toast.success("PDF uploaded successfully!");
    } catch (error) {
      console.error(error);

      toast.error(error.response?.data?.message || "Upload failed.");
    } finally {
      setUploading(false);
      // Allow re-selecting the same file name afterwards.
      input.value = "";
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this PDF?")) return;

    try {
      await pdfService.deletePDF(id);

      if (selectedPDF?._id === id) {
        setSelectedPDF(null);
        setMessages([]);
        setSummary("");
        setNotes("");
        setMcqs("");
        setInterview("");
        setFlashcards("");
      }

      await fetchPDFs();
    } catch (error) {
      console.error(error);

      toast.error("Failed to load PDFs.");
    }
  };

  const handleSelectPDF = (pdf) => {
    setSelectedPDF(pdf);
    setMessages([]);
    setSummary("");
    setNotes("");
    setMcqs("");
    setInterview("");
    setFlashcards("");
  };

  const handleGenerateSummary = async () => {
    if (!selectedPDF) return;

    try {
      setSummaryLoading(true);

      const res = await pdfService.getSummary(selectedPDF._id);

      if (res.success === false) {
        throw new Error(res.message);
      }

      setSummary(
        res.summary ||
        res.data ||
        "No summary generated."
      );
      toast.success("Summary generated successfully!");
    } catch (error) {
      console.error(error);

      toast.error(
        error.response?.data?.message ||
        error.message ||
        "Failed to generate summary."
      );

    } finally {
      setSummaryLoading(false);
    }
  };

  const handleGenerateNotes = async () => {
    if (!selectedPDF) return;

    try {
      setNotesLoading(true);

      const res = await pdfService.getNotes(selectedPDF._id);

      if (res.success === false) {
        throw new Error(res.message);
      }

      setNotes(res.notes || "No study notes generated.");
      toast.success("Study notes generated!");
    } catch (error) {
      toast.error(error.message || "Failed to generate study notes.");
    } finally {
      setNotesLoading(false);
    }
  };

  const handleGenerateMCQs = async () => {
    if (!selectedPDF) return;

    try {
      setMcqsLoading(true);

      const res = await pdfService.getMCQs(selectedPDF._id);

      if (res.success === false) {
        throw new Error(res.message);
      }

      setMcqs(res.mcqs || "No MCQs generated.");
      toast.success("MCQs generated!");
    } catch (error) {
      toast.error(
        error.message || "Failed to generate MCQs."
      );
    } finally {
      setMcqsLoading(false);
    }
  };

  const handleGenerateInterview = async () => {
    if (!selectedPDF) return;

    try {
      setInterviewLoading(true);

      const res =
        await pdfService.getInterviewQuestions(selectedPDF._id);

      if (res.success === false) {
        throw new Error(res.message);
      }

      setInterview(
        res.interview || "No interview questions generated."
      );
      toast.success("Interview questions generated!");
    } catch (error) {
      toast.error(
        error.message ||
        "Failed to generate interview questions."
      );
    } finally {
      setInterviewLoading(false);
    }
  };
  const handleGenerateFlashcards = async () => {
    if (!selectedPDF) return;

    try {
      setFlashcardsLoading(true);

      const res = await pdfService.getFlashcards(
        selectedPDF._id
      );

      if (res.success === false) {
        throw new Error(res.message);
      }

      setFlashcards(
        res.flashcards || "No flashcards generated."
      );
      toast.success("Flashcards generated!");
    } catch (error) {
      toast.error(
        error.message || "Failed to generate flashcards."
      );
    } finally {
      setFlashcardsLoading(false);
    }
  };

  const handleSend = async (question) => {
    if (!selectedPDF) return;

    const userMessage = {
      role: "user",
      text: question,
    };

    setMessages((prev) => [...prev, userMessage]);

    try {
      setChatLoading(true);

      const res = await pdfService.chatWithPDF(
        selectedPDF._id,
        question
      );

      if (res.success === false) {
        throw new Error(res.message);
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: res.answer || "No response generated.",
        },
      ]);
    } catch (error) {
      console.error(error);

      toast.error(
        error.message || "Unable to generate a response."
      );

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text:
            error.message ||
            "Unable to generate a response.",
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  const activeTab = PANEL_TABS.find((tab) => tab.id === panelTab);

  // Switching language invalidates the generated study material (summary,
  // notes, MCQs, interview, flashcards) so the next action regenerates it in
  // the new language instead of showing stale text.
  const handleLanguageChange = () => {
    setSummary("");
    setNotes("");
    setMcqs("");
    setInterview("");
    setFlashcards("");
  };

  return (
    <ModuleShell module="pdf" className="text-ink">
      <PageHeader
        eyebrow="Document workspace"
        icon={FileText}
        title="PDF Intelligence"
        description="Upload PDFs, read them in place, and ask the copilot for answers, summaries, notes, and study material."
        className="mb-6"
        actions={
          <LanguageSelect
            id="pdf-language"
            onChange={handleLanguageChange}
          />
        }
      />

      <div className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)] xl:h-[calc(100dvh-15rem)] xl:min-h-[620px] xl:grid-cols-[260px_minmax(0,1fr)_380px] 2xl:grid-cols-[300px_minmax(0,1fr)_420px]">
        {/* Document library */}
        <PDFSidebar
          pdfs={pdfs}
          loading={loading}
          selectedPDF={selectedPDF}
          uploading={uploading}
          onUpload={handleUpload}
          onSelect={handleSelectPDF}
          onDelete={handleDelete}
        />

        {/* Viewer + copilot. At xl they become sibling grid columns. */}
        <div className="grid min-h-0 gap-4 xl:contents">
          <PDFViewer
            pdf={selectedPDF}
            className="h-[520px] xl:h-full"
          />

          <section
            aria-label="AI copilot"
            className="flex h-[560px] min-h-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface-1 shadow-card xl:h-full"
          >
            {/* Header */}
            <div className="flex shrink-0 items-center gap-2.5 border-b border-line px-4 py-3">
              <span className="module-icon flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
                <Sparkles size={15} aria-hidden="true" />
              </span>

              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-ink">
                  AI Copilot
                </p>

                <p
                  className="truncate text-[11px] text-faint"
                  title={selectedPDF?.originalName}
                >
                  {selectedPDF
                    ? selectedPDF.originalName
                    : "No document selected"}
                </p>
              </div>

              <span
                aria-hidden="true"
                className={`h-2 w-2 shrink-0 rounded-full ${
                  selectedPDF ? "bg-emerald-400" : "bg-line"
                }`}
              />
            </div>

            {/* Tabs */}
            <div
              role="tablist"
              aria-label="AI copilot views"
              className="grid shrink-0 grid-cols-3 gap-1 border-b border-line p-2 lg:grid-cols-6 xl:grid-cols-3"
            >
              {PANEL_TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = panelTab === tab.id;

                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setPanelTab(tab.id)}
                    className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-[11px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--module)]/60 ${
                      isActive
                        ? "module-chip text-ink"
                        : "text-muted hover:bg-surface-2 hover:text-ink"
                    }`}
                  >
                    <Icon
                      size={14}
                      aria-hidden="true"
                      className={
                        isActive ? "text-[var(--module-text)]" : ""
                      }
                    />
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Panels */}
            {panelTab === "chat" ? (
              <div
                role="tabpanel"
                aria-label="Chat"
                className="flex min-h-0 flex-1 flex-col"
              >
                <div className="min-h-0 flex-1 px-3 pt-3">
                  <PDFChatWindow
                    messages={messages}
                    loading={chatLoading}
                    disabled={!selectedPDF}
                    onSuggestion={handleSend}
                  />
                </div>

                <div className="shrink-0 border-t border-line p-3">
                  <PDFChatInput
                    onSend={handleSend}
                    loading={chatLoading}
                    disabled={!selectedPDF}
                  />
                </div>
              </div>
            ) : (
              <div
                role="tabpanel"
                aria-label={activeTab?.label}
                className="min-h-0 flex-1 overflow-y-auto"
              >
                <StudyToolkit
                  tab={panelTab}
                  summary={summary}
                  notes={notes}
                  mcqs={mcqs}
                  interview={interview}
                  flashcards={flashcards}
                  summaryLoading={summaryLoading}
                  notesLoading={notesLoading}
                  mcqsLoading={mcqsLoading}
                  interviewLoading={interviewLoading}
                  flashcardsLoading={flashcardsLoading}
                  onGenerateSummary={handleGenerateSummary}
                  onGenerateNotes={handleGenerateNotes}
                  onGenerateMCQs={handleGenerateMCQs}
                  onGenerateInterview={handleGenerateInterview}
                  onGenerateFlashcards={handleGenerateFlashcards}
                />
              </div>
            )}
          </section>
        </div>
      </div>
    </ModuleShell>
  );
}
