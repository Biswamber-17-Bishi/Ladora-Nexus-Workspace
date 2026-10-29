import { useEffect, useRef, useState } from "react";
import {
  Bot,
  SendHorizonal,
  Sparkles,
  User,
  Plus,
  Trash2,
  PanelLeft,
  X,
} from "lucide-react";

import {
  getChats,
  getChat,
  createChat,
  deleteChat,
  sendMessage as sendChatMessage,
} from "../../services/chatService";

import Button from "../../components/ui/Button";

export default function AIChat() {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const [messages, setMessages] = useState([]);

  const [chats, setChats] = useState([]);

  const [selectedChat, setSelectedChat] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const bottomRef = useRef(null);

  useEffect(() => {
    loadChats().catch(console.error);
  }, []);
  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages]);

  const loadChats = async () => {
    try {
      const data = await getChats();

      if (!data.success) return;

      setChats(data.chats);

      if (data.chats.length > 0) {
        if (!selectedChat) {
          await loadChat(data.chats[0]._id);
        }
      } else {
        setMessages([
          {
            role: "assistant",
            text: "👋 Welcome to Ladora Nexus AI. Start a new conversation.",
          },
        ]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const loadChat = async (id) => {
    try {
      const data = await getChat(id);

      if (!data.success) return;

      setSelectedChat(data.chat);

      if (data.chat.messages.length === 0) {
        setMessages([
          {
            role: "assistant",
            text: "👋 Welcome to Ladora Nexus AI. How can I help you today?",
          },
        ]);
      } else {
        setMessages(data.chat.messages);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleNewChat = async () => {
    try {
      const data = await createChat();

      if (!data.success) return;

      setChats((prev) => [data.chat, ...prev]);

      setSelectedChat(data.chat);

      setMessages([
        {
          role: "assistant",
          text: "👋 Welcome to Ladora Nexus AI. How can I help you today?",
        },
      ]);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteChat(id);

      if (selectedChat?._id === id) {
        setSelectedChat(null);
      }
      await loadChats();
    } catch (err) {
      console.error(err);
    }
  };

  const sendMessage = async () => {
    if (!message.trim() || loading) return;

    let chatId = selectedChat?._id;

    try {
      if (!chatId) {
        const newChat = await createChat();

        if (!newChat.success) return;

        chatId = newChat.chat._id;

        setSelectedChat(newChat.chat);

        setChats((prev) => [newChat.chat, ...prev]);
      }

      const userMessage = {
        role: "user",
        text: message,
      };

      setMessages((prev) => [...prev, userMessage]);

      const currentMessage = message;

      setMessage("");

      setLoading(true);

      const data = await sendChatMessage(
        chatId,
        currentMessage
      );

      if (!data.success) {
        throw new Error(
          data.message || "Failed to send message."
        );
      }

      setSelectedChat(data.chat);

      setMessages(data.chat.messages);

      setChats((prev) =>
        prev.map((chat) =>
          chat._id === data.chat._id ? data.chat : chat
        )
      );
    } catch (error) {
      console.error(error);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: "❌ " + error.message,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-[calc(100vh-80px)] bg-bg-deep text-ink">
      {/* Sidebar: inline on lg+, off-canvas drawer below */}
      <aside className="fixed inset-y-0 left-0 z-40 w-72 -translate-x-full overflow-y-auto border-r border-line bg-bg-deep/95 backdrop-blur-xl transition-transform duration-200 lg:static lg:z-auto lg:translate-x-0 lg:bg-bg-deep/60">
        <div className="flex items-center justify-between border-b border-line p-5">
          <Button
            plain
            fullWidth
            onClick={handleNewChat}
            leftIcon={<Plus size={18} />}
          >
            New Chat
          </Button>

          <Button
            plain
            size="icon"
            variant="ghost"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close chat list"
            className="ml-3 shrink-0 lg:hidden"
          >
            <X size={18} />
          </Button>
        </div>

        <div className="p-4">
          <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-faint">
            Recent Chats
          </p>

          <div className="max-h-[60vh] space-y-2 overflow-y-auto pr-1">
            {chats.map((chat) => (
              <button
                key={chat._id}
                onClick={() => loadChat(chat._id)}
                className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-left transition ${selectedChat?._id === chat._id
                  ? "bg-accent text-ink"
                  : "text-muted hover:bg-surface-2"
                  }`}
              >
                <span className="truncate">
                  {chat.title}
                </span>

                <Trash2
                  size={15}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(chat._id);
                  }}
                  className="text-faint hover:text-red-400"
                />
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* Backdrop (mobile only) */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
        />
      )}

      {/* Main */}
      <div className="flex flex-1 flex-col">

        {/* Header */}
        <div className="flex items-center justify-between border-b border-line bg-surface-1/50 px-4 py-5 sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Button
              plain
              size="icon"
              variant="ghost"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open chat list"
              className="shrink-0 text-ink lg:hidden"
            >
              <PanelLeft size={18} />
            </Button>

            <div className="min-w-0">
              <h2 className="truncate text-2xl font-bold">
                {selectedChat?.title || "AI Chat Assistant"}
              </h2>

              <p className="truncate text-sm text-muted">
                Powered by Gemini AI
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-full bg-accent/10 px-4 py-2 text-cyan">
            <Sparkles size={16} />
            AI Online
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-8 space-y-6">

          {messages.map((msg, index) => (
            <div
              key={index}
              className={`flex ${msg.role === "assistant"
                ? "justify-start"
                : "justify-end"
                }`}
            >
              <div
                className={`flex max-w-3xl gap-4 rounded-2xl p-5 ${msg.role === "assistant"
                  ? "border border-line bg-surface-1"
                  : "bg-accent"
                  }`}
              >
                <div className="mt-1">
                  {msg.role === "assistant" ? (
                    <Bot size={22} />
                  ) : (
                    <User size={22} />
                  )}
                </div>

                <p className="whitespace-pre-wrap leading-7">
                  {msg.text}
                </p>
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface-1 px-5 py-4">
                <Bot size={20} />
                <span>Gemini is thinking...</span>
              </div>
            </div>
          )}

          <div ref={bottomRef}></div>

        </div>
        {/* Input */}
        <div className="border-t border-line bg-surface-1/50 p-6">
          <div className="flex items-center gap-4 rounded-2xl border border-line bg-surface-1 px-5 py-4">

            <input
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder="Ask anything..."
              className="flex-1 bg-transparent text-ink placeholder:text-faint focus:outline-none"
            />

            <Button
              plain
              size="iconLg"
              onClick={sendMessage}
              disabled={loading || !message.trim()}
            >
              <SendHorizonal size={20} />
            </Button>

          </div>

          <p className="mt-3 text-center text-xs text-faint">
            Gemini AI may produce inaccurate information. Verify important
            responses.
          </p>
        </div>

      </div>
    </div>
  );
}