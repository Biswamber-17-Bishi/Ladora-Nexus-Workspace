import { useEffect, useRef } from "react";

export default function PDFChatWindow({
  messages = [],
  loading = false,
}) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, loading]);

  return (
    <div className="bg-slate-900 border border-slate-700 rounded-xl h-[500px] overflow-y-auto p-5">
      {messages.length === 0 ? (
        <div className="h-full flex items-center justify-center text-center text-gray-400">
          <div>
            <div className="text-5xl mb-3">🤖</div>

            <h3 className="text-xl font-semibold mb-2">
              Chat with your PDF
            </h3>

            <p>
              Ask questions about the uploaded document.
            </p>

            <p className="text-sm mt-2">
              Example:
            </p>

            <div className="mt-3 space-y-2 text-sm">
              <div className="bg-slate-800 rounded-lg px-3 py-2">
                What is React?
              </div>

              <div className="bg-slate-800 rounded-lg px-3 py-2">
                Summarize chapter 2.
              </div>

              <div className="bg-slate-800 rounded-lg px-3 py-2">
                Explain the conclusion.
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {messages.map((msg, index) => (
            <div
              key={index}
              className={`flex ${
                msg.role === "user"
                  ? "justify-end"
                  : "justify-start"
              }`}
            >
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-3 whitespace-pre-wrap ${
                  msg.role === "user"
                    ? "bg-blue-600 text-white"
                    : "bg-slate-800 text-gray-100 border border-slate-700"
                }`}
              >
                <div className="text-xs opacity-70 mb-2 font-semibold">
                  {msg.role === "user"
                    ? "You"
                    : "Ladora Nexus AI"}
                </div>

                <div>{msg.text}</div>
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="bg-slate-800 border border-slate-700 rounded-2xl px-4 py-3">
                <div className="text-xs text-gray-400 mb-2">
                  Ladora Nexus AI
                </div>

                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-blue-400 animate-bounce"></span>
                  <span
                    className="w-2 h-2 rounded-full bg-blue-400 animate-bounce"
                    style={{ animationDelay: "0.2s" }}
                  ></span>
                  <span
                    className="w-2 h-2 rounded-full bg-blue-400 animate-bounce"
                    style={{ animationDelay: "0.4s" }}
                  ></span>
                </div>
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      )}
    </div>
  );
}