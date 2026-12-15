import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  Bot,
  Mic,
  MicOff,
  PhoneOff,
  Send,
  Sparkles,
  Trash2,
  User,
  Volume2,
  VolumeX,
} from "lucide-react";

import { generateVoiceResponse } from "../../services/voiceService";

import Button from "../../components/ui/Button";
import PageHeader from "../../components/shared/PageHeader";
import Panel from "../../components/shared/Panel";
import ModuleShell from "../../components/shared/ModuleShell";
import LanguageSelect from "../../components/shared/LanguageSelect";
import { useOutputLanguage } from "../../lib/outputLanguage";
import { speechLocale } from "../../data/languages";
import { fieldAreaClass } from "../../styles/fieldClasses";

const PROMPTS = [
  "Explain artificial intelligence in simple words.",
  "Summarise my day into three priorities.",
  "Help me practise a job interview answer.",
];

const WAVE_BARS = [0, 0.16, 0.32, 0.48, 0.26, 0.1];

export default function VoiceAssistant() {
  const [message, setMessage] = useState("");
  const [conversation, setConversation] = useState([]);

  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [loading, setLoading] = useState(false);

  const languageCode = useOutputLanguage();
  const language = speechLocale(languageCode);
  const [autoSpeak, setAutoSpeak] = useState(true);

  const recognitionRef = useRef(null);
  const messagesEndRef = useRef(null);

  const live = isListening || isSpeaking || loading;

  const status = loading
    ? { label: "Thinking", hint: "Putting the answer together" }
    : isSpeaking
      ? { label: "Speaking", hint: "Tap the orb or mute to interrupt" }
      : isListening
        ? { label: "Listening", hint: "Speak naturally — I'm capturing it" }
        : conversation.length > 0
          ? {
              label: "On the call",
              hint: "Paused — tap the orb to keep talking",
            }
          : { label: "Ready", hint: "Tap the orb to start a voice conversation" };

  // ==========================
  // Auto Scroll
  // ==========================
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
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
      toast.error("Text-to-speech is not supported in this browser.");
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
      window.SpeechRecognition || window.webkitSpeechRecognition;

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

      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }

      setMessage(transcript.trim());
    };

    recognition.onerror = (event) => {
      console.error("Speech Recognition Error:", event.error);

      setIsListening(false);

      if (event.error === "not-allowed") {
        toast.error("Microphone permission was denied.");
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

  const toggleMic = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  // ==========================
  // Send Message
  // ==========================
  const handleSend = async () => {
    const trimmedMessage = message.trim();

    if (!trimmedMessage) {
      toast.error("Type a message or use the microphone first.");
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

    setConversation((prev) => [...prev, userMessage]);

    setMessage("");
    setLoading(true);

    try {
      const result = await generateVoiceResponse({
        message: trimmedMessage,
        conversation: previousConversation,
      });

      if (!result.success) {
        throw new Error(result.message || "Failed to generate response.");
      }

      const assistantMessage = {
        role: "assistant",
        text: result.reply,
      };

      setConversation((prev) => [...prev, assistantMessage]);

      if (autoSpeak) {
        speakText(result.reply);
      }
    } catch (error) {
      console.error("Voice Assistant Error:", error);

      toast.error(error.message || "Voice Assistant failed to respond.");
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
      !event.shiftKey &&
      !event.nativeEvent.isComposing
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

  const toggleSpeaker = () => {
    if (autoSpeak) {
      stopSpeaking();
    }

    setAutoSpeak((prev) => !prev);
  };

  return (
    <ModuleShell module="voice" className="space-y-6 text-ink">
      <PageHeader
        eyebrow="Live voice"
        icon={Mic}
        title="Talk it through, out loud"
        description="A hands-free conversation with Ladora Nexus. Speak naturally, interrupt anytime, and keep a full transcript of every call."
        actions={
          <Button
            plain
            variant="secondary"
            size="md"
            type="button"
            onClick={clearConversation}
            leftIcon={<Trash2 size={16} />}
          >
            Clear call
          </Button>
        }
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)]">
        {/* Call stage */}
        <section className="module-surface relative isolate flex flex-col overflow-hidden">
          <div
            className="pointer-events-none absolute inset-0 -z-10"
            aria-hidden="true"
          >
            <div
              className="absolute left-1/2 top-6 h-64 w-64 -translate-x-1/2 rounded-full blur-[90px]"
              style={{ background: "var(--module-soft-hover)" }}
            />
          </div>

          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
            <div className="flex items-center gap-2 text-xs font-medium">
              <span
                className="h-2 w-2 rounded-full"
                style={{
                  background: live ? "var(--module)" : "var(--color-muted)",
                  boxShadow: live ? "0 0 0 4px var(--module-soft)" : "none",
                }}
                aria-hidden="true"
              />
              <span className="text-muted">
                {conversation.length > 0
                  ? `${Math.ceil(conversation.length / 2)} turn${
                      conversation.length > 2 ? "s" : ""
                    } this call`
                  : "New call"}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <LanguageSelect
                id="voice-language"
                label="Voice and reply language"
                title="Choose the language the assistant speaks and writes in"
              />
            </div>
          </div>

          {/* Orb */}
          <div className="flex flex-1 flex-col items-center justify-center px-6 py-10 sm:py-14">
            <button
              type="button"
              onClick={toggleMic}
              disabled={loading}
              aria-pressed={isListening}
              aria-label={isListening ? "Stop listening" : "Start speaking"}
              className="voice-orb h-40 w-40 shrink-0 text-white outline-none transition-transform duration-200 hover:scale-[1.02] focus-visible:ring-4 focus-visible:ring-[var(--module)]/40 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70 sm:h-48 sm:w-48"
              data-live={live}
            >
              <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <span className="flex items-end gap-1.5" aria-hidden="true">
                  {WAVE_BARS.map((delay, index) => (
                    <span
                      key={index}
                      className="voice-bar"
                      data-live={live}
                      style={{
                        height: 22 + (index % 3) * 9,
                        animationDelay: `${delay}s`,
                        opacity: isListening || isSpeaking ? 1 : 0.45,
                      }}
                    />
                  ))}
                </span>
              </span>
            </button>

            <div className="mt-8 text-center">
              <p className="text-lg font-semibold text-ink sm:text-xl">
                {status.label}
              </p>
              <p className="mt-1 text-sm text-muted">{status.hint}</p>
            </div>

            {/* Live caption */}
            <div className="mt-6 min-h-[64px] w-full max-w-md rounded-xl border border-line bg-bg-deep/40 px-4 py-3 text-center">
              {isListening && message ? (
                <>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-faint">
                    Hearing
                  </p>
                  <p className="mt-1 line-clamp-3 text-sm leading-6 text-ink">
                    {message}
                  </p>
                </>
              ) : isSpeaking ? (
                <>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-faint">
                    Assistant
                  </p>
                  <p className="mt-1 line-clamp-3 text-sm leading-6 text-ink">
                    {conversation[conversation.length - 1]?.text}
                  </p>
                </>
              ) : loading ? (
                <span className="inline-flex items-center gap-2 text-sm text-muted">
                  <span className="flex gap-1" aria-hidden="true">
                    {[0, 0.15, 0.3].map((delay) => (
                      <span
                        key={delay}
                        className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--module)]"
                        style={{ animationDelay: `${delay}s` }}
                      />
                    ))}
                  </span>
                  Generating a reply…
                </span>
              ) : (
                <p className="text-sm text-faint">
                  {conversation.length > 0
                    ? "Tap the orb to ask a follow-up."
                    : "Your live transcript appears here as you speak."}
                </p>
              )}
            </div>

            {/* Controls */}
            <div className="mt-7 flex items-center gap-3">
              <button
                type="button"
                onClick={toggleSpeaker}
                aria-pressed={autoSpeak}
                title={autoSpeak ? "Mute assistant voice" : "Unmute assistant voice"}
                aria-label={autoSpeak ? "Mute assistant voice" : "Unmute assistant voice"}
                className={`flex h-12 w-12 items-center justify-center rounded-full border transition-colors ${
                  autoSpeak
                    ? "border-[var(--module-ring)] bg-[var(--module-soft)] text-[var(--module-text)]"
                    : "border-line bg-surface-2 text-faint hover:text-ink"
                }`}
              >
                {autoSpeak ? <Volume2 size={19} /> : <VolumeX size={19} />}
              </button>

              <button
                type="button"
                onClick={toggleMic}
                disabled={loading}
                aria-label={isListening ? "Stop listening" : "Start listening"}
                aria-pressed={isListening}
                className={`flex h-16 w-16 items-center justify-center rounded-full text-white shadow-lg transition-transform duration-200 active:scale-95 disabled:opacity-60 ${
                  isListening ? "bg-red-600 hover:bg-red-500" : "module-btn"
                }`}
              >
                {isListening ? <MicOff size={24} /> : <Mic size={24} />}
              </button>

              <button
                type="button"
                onClick={() => {
                  stopSpeaking();
                  stopListening();
                }}
                disabled={!live}
                title="Stop the assistant"
                aria-label="Stop the assistant"
                className="flex h-12 w-12 items-center justify-center rounded-full border border-line bg-surface-2 text-muted transition-colors hover:border-red-500/40 hover:text-red-400 disabled:opacity-40"
              >
                <PhoneOff size={19} />
              </button>
            </div>

            <p className="mt-5 text-center text-[11px] text-faint">
              {autoSpeak ? "Assistant voice is on" : "Assistant voice is muted"} ·
              uses your browser&apos;s speech engine
            </p>
          </div>
        </section>

        {/* Transcript + fallback composer */}
        <div className="space-y-4">
          <Panel
            icon={Bot}
            title="Live transcript"
            description="Everything said on this call, in order."
            bodyClassName="max-h-[46vh] min-h-[260px] overflow-y-auto pr-1"
          >
            {conversation.length === 0 && !loading ? (
              <div className="flex min-h-[240px] flex-col items-center justify-center rounded-xl border border-dashed border-line bg-bg-deep/30 px-5 py-8 text-center">
                <span className="module-icon mb-4 flex h-12 w-12 items-center justify-center rounded-2xl">
                  <Sparkles size={21} aria-hidden="true" />
                </span>
                <p className="text-sm font-semibold text-ink">
                  The transcript starts with you
                </p>
                <p className="mt-1 max-w-xs text-xs leading-6 text-faint">
                  Tap the orb and speak, or pick one of the prompts below to start
                  with a text message.
                </p>
              </div>
            ) : (
              <ol className="space-y-3">
                {conversation.map((item, index) => {
                  const isUser = item.role === "user";

                  return (
                    <li
                      key={index}
                      className={`flex gap-2.5 ${isUser ? "flex-row-reverse" : ""}`}
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                          isUser
                            ? "bg-surface-2 text-muted"
                            : "module-icon rounded-full"
                        }`}
                        aria-hidden="true"
                      >
                        {isUser ? <User size={15} /> : <Bot size={15} />}
                      </span>

                      <div
                        className={`max-w-[85%] rounded-xl px-3.5 py-2.5 ${
                          isUser
                            ? "bg-[var(--module-soft)] text-ink"
                            : "border border-line bg-surface-2/60 text-ink"
                        }`}
                      >
                        <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-faint">
                          {isUser ? "You" : "Ladora"}
                        </p>
                        <p className="whitespace-pre-wrap break-words text-sm leading-6">
                          {item.text}
                        </p>

                        {!isUser && (
                          <button
                            type="button"
                            onClick={() => speakText(item.text)}
                            className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-[var(--module-text)] transition-colors hover:text-ink"
                          >
                            <Volume2 size={12} aria-hidden="true" />
                            Play
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}

                {loading && (
                  <li className="flex gap-2.5">
                    <span className="module-icon flex h-8 w-8 shrink-0 items-center justify-center rounded-full">
                      <Bot size={15} aria-hidden="true" />
                    </span>
                    <div className="rounded-xl border border-line bg-surface-2/60 px-3.5 py-2.5">
                      <span className="flex gap-1" aria-hidden="true">
                        {[0, 0.15, 0.3].map((delay) => (
                          <span
                            key={delay}
                            className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--module)]"
                            style={{ animationDelay: `${delay}s` }}
                          />
                        ))}
                      </span>
                    </div>
                  </li>
                )}

                <li ref={messagesEndRef} aria-hidden="true" />
              </ol>
            )}
          </Panel>

          <Panel icon={Mic} title="Type instead">
            <label htmlFor="voice-message" className="sr-only">
              Message
            </label>
            <textarea
              id="voice-message"
              rows={2}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                isListening ? "Listening — keep speaking…" : "Speak or type your message…"
              }
              className={`max-h-32 min-h-[52px] resize-none ${fieldAreaClass}`}
            />

            <p className="mt-1.5 text-[11px] text-faint">
              Enter sends · Shift+Enter adds a new line
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button
                plain
                variant="module"
                size="md"
                type="button"
                onClick={handleSend}
                disabled={loading || !message.trim()}
                loading={loading}
                rightIcon={<Send size={16} />}
              >
                Send message
              </Button>

              <Button
                plain
                variant="secondary"
                size="md"
                type="button"
                onClick={toggleMic}
                disabled={loading}
                leftIcon={isListening ? <MicOff size={16} /> : <Mic size={16} />}
              >
                {isListening ? "Stop listening" : "Use microphone"}
              </Button>
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5 border-t border-line pt-3">
              {PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => setMessage(prompt)}
                  className="max-w-full truncate rounded-full border border-line bg-surface-2/50 px-2.5 py-1 text-[11px] text-muted transition-colors hover:border-[var(--module-ring)] hover:text-ink"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </Panel>
        </div>
      </div>
    </ModuleShell>
  );
}
