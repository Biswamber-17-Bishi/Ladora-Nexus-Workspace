import { useState } from "react";
import { Send } from "lucide-react";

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
      className="flex items-center gap-2"
    >
      <input
        type="text"
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
        placeholder={
          disabled
            ? "Select a document first…"
            : "Ask anything about this PDF…"
        }
        aria-label="Question about this PDF"
        autoComplete="off"
        disabled={loading || disabled}
        className={`min-w-0 flex-1 ${fieldClass}`}
      />

      <Button
        plain
        type="submit"
        disabled={loading || disabled || !question.trim()}
        aria-label="Send question"
        className="shrink-0"
        rightIcon={loading ? undefined : <Send size={15} />}
      >
        {loading ? "Thinking…" : "Send"}
      </Button>
    </form>
  );
}
