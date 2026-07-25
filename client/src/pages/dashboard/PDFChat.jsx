import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import pdfService from "../../services/pdfService";

import UploadBox from "../../components/pdf/UploadBox";
import PDFSidebar from "../../components/pdf/PDFSidebar";
import PDFViewer from "../../components/pdf/PDFViewer";
import PDFChatWindow from "../../components/pdf/PDFChatWindow";
import PDFChatInput from "../../components/pdf/PDFChatInput";
import StudyToolkit from "../../components/pdf/StudyToolkit";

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

  useEffect(() => {
    fetchPDFs();
  }, []);

  const fetchPDFs = async () => {
    try {
      setLoading(true);

      const res = await pdfService.getAllPDFs();

      const list = res.pdfs || [];

      setPdfs(list);

      if (!selectedPDF && list.length > 0) {
        setSelectedPDF(list[0]);
        setSummary("");
      }
    } catch (error) {
      console.error(error);
      toast.error("Failed to load PDFs.");
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e) => {
    const file = e.target.files[0];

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
        error.message ||
        "Failed to generate flashcards."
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
  return (
    <div className="min-h-screen bg-slate-950 text-white p-6">
      <div className="max-w-[1800px] mx-auto">

        <h1 className="text-3xl font-bold mb-2">
          PDF Intelligence
        </h1>

        <p className="text-gray-400 mb-6">
          Upload PDFs, read them, and chat with AI.
        </p>

        <UploadBox
          uploading={uploading}
          onUpload={handleUpload}
        />

        <div className="grid lg:grid-cols-12 gap-6 mt-6">
          {/* Left Sidebar */}

          <div className="col-span-12 lg:col-span-3">
            <PDFSidebar
              pdfs={pdfs}
              loading={loading}
              selectedPDF={selectedPDF}
              onSelect={handleSelectPDF}
              onDelete={handleDelete}
            />
          </div>

          {/* PDF Viewer */}

          <div className="col-span-12 lg:col-span-5">
            <PDFViewer pdf={selectedPDF} />
          </div>

          {/* AI Panel */}

          <div className="col-span-12 lg:col-span-4 space-y-6">
            {/* AI Summary */}
            <StudyToolkit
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

            {/* AI Chat */}
            <div className="bg-slate-900 border border-slate-700 rounded-xl p-5 h-[520px] flex flex-col">
              <div className="border-b border-slate-700 pb-4">
                <h2 className="text-xl font-semibold">
                  {selectedPDF
                    ? selectedPDF.originalName
                    : "AI Assistant"}
                </h2>
                <p className="text-gray-400 text-sm mt-1">
                  {selectedPDF
                    ? "Ask anything about this PDF."
                    : "Select a PDF from the left."}
                </p>
              </div>

              <div className="flex-1 overflow-hidden mt-4">
                <PDFChatWindow
                  messages={messages}
                  loading={chatLoading}
                />
              </div>

              <PDFChatInput
                onSend={handleSend}
                loading={chatLoading}
                disabled={!selectedPDF}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
