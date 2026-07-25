import { useState } from "react";

export default function PDFChatInput({
  onSend,
  loading = false,
  disabled = false,
}) {
  const [question, setQuestion] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();

    const text = question.trim();

    if (!text || loading || disabled) return;

    onSend(text);

    setQuestion("");
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-4 flex gap-3"
    >
      <input
        type="text"
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
        placeholder={
          disabled
            ? "Select a PDF first..."
            : "Ask anything about this PDF..."
        }
        disabled={loading || disabled}
        className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
      />

      <button
        type="submit"
        disabled={loading || disabled}
        className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition font-medium"
      >
        {loading ? "Thinking..." : "Send"}
      </button>
    </form>
  );
}