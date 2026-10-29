import { useState } from "react";
import Button from "../ui/Button";
import { fieldClass } from "../../styles/fieldClasses";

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
        className={`flex-1 ${fieldClass}`}
      />

      <Button
        plain
        type="submit"
        disabled={loading || disabled}
      >
        {loading ? "Thinking..." : "Send"}
      </Button>
    </form>
  );
}