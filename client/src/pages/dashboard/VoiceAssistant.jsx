import { useEffect, useRef, useState } from "react";
import toast, { Toaster } from "react-hot-toast";
import {
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  Trash2,
  Bot,
  User,
  Languages,
} from "lucide-react";

import {
  generateVoiceResponse,
} from "../../services/voiceService";

export default function VoiceAssistant() {
  const [message, setMessage] = useState("");
  const [conversation, setConversation] = useState([]);

  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [loading, setLoading] = useState(false);

  const [language, setLanguage] = useState("en-IN");
  const [autoSpeak, setAutoSpeak] = useState(true);

  const recognitionRef = useRef(null);
  const messagesEndRef = useRef(null);

  // ==========================
  // Auto Scroll
  // ==========================
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [conversation, loading]);

  // ==========================
  // Cleanup
  // ==========================
  useEffect(() => {
    return () => {
      recognitionRef.current?.stop?.();

      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // ==========================
  // Speak AI Response
  // ==========================
  const speakText = (text) => {
    if (!text?.trim()) {
      return;
    }

    if (!("speechSynthesis" in window)) {
      toast.error(
        "Text-to-speech is not supported in this browser."
      );
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);

    utterance.lang = language;
    utterance.rate = 1;
    utterance.pitch = 1;

    utterance.onstart = () => {
      setIsSpeaking(true);
    };

    utterance.onend = () => {
      setIsSpeaking(false);
    };

    utterance.onerror = () => {
      setIsSpeaking(false);
    };

    window.speechSynthesis.speak(utterance);
  };

  // ==========================
  // Stop Speaking
  // ==========================
  const stopSpeaking = () => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    setIsSpeaking(false);
  };

  // ==========================
  // Start Voice Recognition
  // ==========================
  const startListening = () => {
    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      toast.error(
        "Speech recognition is not supported in this browser. Try Chrome or Edge."
      );
      return;
    }

    // Stop AI speaking before listening
    stopSpeaking();

    // Stop previous recognition instance
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore already stopped recognition
      }
    }

    const recognition = new SpeechRecognition();

    recognition.lang = language;
    recognition.continuous = false;
    recognition.interimResults = true;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event) => {
      let transcript = "";

      for (
        let i = event.resultIndex;
        i < event.results.length;
        i++
      ) {
        transcript += event.results[i][0].transcript;
      }

      setMessage(transcript.trim());
    };

    recognition.onerror = (event) => {
      console.error(
        "Speech Recognition Error:",
        event.error
      );

      setIsListening(false);

      if (event.error === "not-allowed") {
        toast.error(
          "Microphone permission was denied."
        );
        return;
      }

      if (event.error === "no-speech") {
        toast.error("No speech detected.");
        return;
      }

      toast.error("Voice recognition failed.");
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
    } catch (error) {
      console.error(error);
      setIsListening(false);
    }
  };

  // ==========================
  // Stop Voice Recognition
  // ==========================
  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore
      }
    }

    setIsListening(false);
  };

  // ==========================
  // Send Message
  // ==========================
  const handleSend = async () => {
    const trimmedMessage = message.trim();

    if (!trimmedMessage) {
      toast.error(
        "Type a message or use the microphone first."
      );
      return;
    }

    if (loading) {
      return;
    }

    stopListening();

    const previousConversation = conversation;

    const userMessage = {
      role: "user",
      text: trimmedMessage,
    };

    setConversation((prev) => [
      ...prev,
      userMessage,
    ]);

    setMessage("");
    setLoading(true);

    try {
      const result = await generateVoiceResponse({
        message: trimmedMessage,
        conversation: previousConversation,
      });

      if (!result.success) {
        throw new Error(
          result.message ||
            "Failed to generate response."
        );
      }

      const assistantMessage = {
        role: "assistant",
        text: result.reply,
      };

      setConversation((prev) => [
        ...prev,
        assistantMessage,
      ]);

      if (autoSpeak) {
        speakText(result.reply);
      }
    } catch (error) {
      console.error(
        "Voice Assistant Error:",
        error
      );

      toast.error(
        error.message ||
          "Voice Assistant failed to respond."
      );
    } finally {
      setLoading(false);
    }
  };

  // ==========================
  // Enter To Send
  // ==========================
  const handleKeyDown = (event) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey
    ) {
      event.preventDefault();
      handleSend();
    }
  };

  // ==========================
  // Clear Conversation
  // ==========================
  const clearConversation = () => {
    stopListening();
    stopSpeaking();

    setConversation([]);
    setMessage("");

    toast.success("Conversation cleared.");
  };

  return (
    <>
      <Toaster position="top-right" />

      <div className="space-y-6">

        {/* ==========================
            Header
        ========================== */}
        <div className="rounded-3xl border border-slate-800 bg-slate-900 p-8 shadow-xl">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">

            <div className="flex items-center gap-4">
              <div className="rounded-2xl bg-purple-600/20 p-3">
                <Mic
                  size={32}
                  className="text-purple-400"
                />
              </div>

              <div>
                <h1 className="text-4xl font-bold text-white">
                  Voice Assistant
                </h1>

                <p className="mt-2 text-slate-400">
                  Talk naturally with Ladora Nexus
                  using your voice.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={clearConversation}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 font-medium text-slate-300 transition hover:bg-slate-700"
            >
              <Trash2 size={18} />
              Clear Conversation
            </button>

          </div>
        </div>

        {/* ==========================
            Settings
        ========================== */}
        <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6">

          <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">

            {/* Language */}
            <div className="flex items-center gap-3">
              <Languages
                size={20}
                className="text-blue-400"
              />

              <div>
                <label className="mb-1 block text-sm text-slate-400">
                  Voice Language
                </label>

                <select
                  value={language}
                  onChange={(e) =>
                    setLanguage(e.target.value)
                  }
                  className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-white outline-none focus:border-blue-500"
                >
                  <option value="en-IN">
                    English (India)
                  </option>

                  <option value="hi-IN">
                    Hindi
                  </option>

                  <option value="or-IN">
                    Odia
                  </option>

                  <option value="bn-IN">
                    Bengali
                  </option>

                  <option value="te-IN">
                    Telugu
                  </option>

                  <option value="ta-IN">
                    Tamil
                  </option>

                  <option value="mr-IN">
                    Marathi
                  </option>

                  <option value="gu-IN">
                    Gujarati
                  </option>

                  <option value="kn-IN">
                    Kannada
                  </option>

                  <option value="ml-IN">
                    Malayalam
                  </option>

                  <option value="pa-IN">
                    Punjabi
                  </option>

                  <option value="en-US">
                    English (US)
                  </option>
                </select>
              </div>
            </div>

            {/* Auto Speak */}
            <label className="flex cursor-pointer items-center gap-3 text-slate-300">
              <input
                type="checkbox"
                checked={autoSpeak}
                onChange={(e) =>
                  setAutoSpeak(e.target.checked)
                }
                className="h-4 w-4"
              />

              <Volume2
                size={19}
                className="text-green-400"
              />

              Automatically speak AI responses
            </label>

          </div>
        </div>

        {/* ==========================
            Main Assistant
        ========================== */}
        <div className="rounded-3xl border border-slate-800 bg-slate-900 shadow-xl">

          {/* Conversation */}
          <div className="h-[500px] overflow-y-auto p-6">

            {conversation.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center">

                <div className="mb-5 rounded-full bg-purple-600/20 p-6">
                  <Mic
                    size={46}
                    className="text-purple-400"
                  />
                </div>

                <h2 className="text-2xl font-bold text-white">
                  Start a conversation
                </h2>

                <p className="mt-2 max-w-md text-slate-400">
                  Press the microphone and speak, or
                  type your message below.
                </p>

                <p className="mt-4 text-sm text-slate-500">
                  Try: "Explain artificial intelligence
                  in simple words."
                </p>

              </div>
            ) : (
              <div className="space-y-5">

                {conversation.map(
                  (item, index) => {
                    const isUser =
                      item.role === "user";

                    return (
                      <div
                        key={index}
                        className={`flex ${
                          isUser
                            ? "justify-end"
                            : "justify-start"
                        }`}
                      >
                        <div
                          className={`flex max-w-[80%] gap-3 ${
                            isUser
                              ? "flex-row-reverse"
                              : ""
                          }`}
                        >
                          {/* Avatar */}
                          <div
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                              isUser
                                ? "bg-blue-600"
                                : "bg-purple-600"
                            }`}
                          >
                            {isUser ? (
                              <User size={19} />
                            ) : (
                              <Bot size={19} />
                            )}
                          </div>

                          {/* Message */}
                          <div
                            className={`rounded-2xl px-4 py-3 ${
                              isUser
                                ? "bg-blue-600 text-white"
                                : "bg-slate-800 text-slate-200"
                            }`}
                          >
                            <p className="whitespace-pre-wrap leading-7">
                              {item.text}
                            </p>

                            {!isUser && (
                              <button
                                type="button"
                                onClick={() =>
                                  speakText(
                                    item.text
                                  )
                                }
                                className="mt-3 flex items-center gap-1 text-xs text-purple-300 hover:text-purple-200"
                              >
                                <Volume2
                                  size={14}
                                />
                                Speak
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  }
                )}

                {/* AI Loading */}
                {loading && (
                  <div className="flex justify-start">
                    <div className="flex items-center gap-3 rounded-2xl bg-slate-800 px-5 py-4 text-slate-300">
                      <Bot size={18} />

                      <span>
                        Ladora Nexus is thinking...
                      </span>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>
            )}

          </div>

          {/* ==========================
              Voice Status
          ========================== */}
          {(isListening || isSpeaking) && (
            <div className="border-t border-slate-800 px-6 py-3">

              {isListening && (
                <div className="flex items-center gap-2 text-sm font-medium text-red-400">
                  <span className="h-3 w-3 animate-pulse rounded-full bg-red-500" />
                  Listening...
                </div>
              )}

              {isSpeaking && (
                <div className="flex items-center justify-between">

                  <div className="flex items-center gap-2 text-sm font-medium text-green-400">
                    <Volume2 size={17} />
                    Speaking...
                  </div>

                  <button
                    type="button"
                    onClick={stopSpeaking}
                    className="flex items-center gap-2 text-sm text-red-400 hover:text-red-300"
                  >
                    <VolumeX size={16} />
                    Stop Speaking
                  </button>

                </div>
              )}

            </div>
          )}

          {/* ==========================
              Input Area
          ========================== */}
          <div className="border-t border-slate-800 p-5">

            <div className="flex items-end gap-3">

              {/* Microphone */}
              <button
                type="button"
                onClick={
                  isListening
                    ? stopListening
                    : startListening
                }
                disabled={loading}
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition ${
                  isListening
                    ? "bg-red-600 text-white hover:bg-red-700"
                    : "bg-purple-600 text-white hover:bg-purple-700"
                } disabled:opacity-50`}
                title={
                  isListening
                    ? "Stop listening"
                    : "Start listening"
                }
              >
                {isListening ? (
                  <MicOff size={21} />
                ) : (
                  <Mic size={21} />
                )}
              </button>

              {/* Text */}
              <textarea
                rows={2}
                value={message}
                onChange={(e) =>
                  setMessage(e.target.value)
                }
                onKeyDown={handleKeyDown}
                placeholder={
                  isListening
                    ? "Listening..."
                    : "Speak or type your message..."
                }
                className="max-h-40 min-h-[48px] flex-1 resize-none rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none placeholder:text-slate-500 focus:border-blue-500"
              />

              {/* Send */}
              <button
                type="button"
                onClick={handleSend}
                disabled={
                  loading || !message.trim()
                }
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                title="Send message"
              >
                <Send size={20} />
              </button>

            </div>

            <p className="mt-3 text-center text-xs text-slate-500">
              Press Enter to send • Shift + Enter
              for a new line
            </p>

          </div>
        </div>
      </div>
    </>
  );
}