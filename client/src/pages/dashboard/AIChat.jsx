import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { Archive, GitBranch, PanelLeft, Pin } from "lucide-react";

import {
  branchChat,
  createChat,
  deleteChat,
  deleteMessage,
  editMessageStream,
  getChat,
  getChats,
  regenerateStream,
  sendMessageStream,
  setFeedback,
  updateChat,
} from "../../services/chatService";

import ChatSidebar from "../../components/chat/ChatSidebar";
import MessageList from "../../components/chat/MessageList";
import Composer from "../../components/chat/Composer";

/**
 * AI Chat 2.0 — conversational workspace orchestrator.
 * Owns conversation state and the three streaming flows (send / edit /
 * regenerate). UI lives in components/chat/*.
 */
export default function AIChat() {
  const [chats, setChats] = useState([]);
  const [chatsLoading, setChatsLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");

  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);

  const [input, setInput] = useState("");
  const [style, setStyle] = useState("standard");
  const [streaming, setStreaming] = useState(false);
  const [liveText, setLiveText] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const abortRef = useRef(null);
  const liveTextRef = useRef("");
  const activeChatRef = useRef(null);
  const searchRef = useRef(null);
  const composerRef = useRef(null);

  // Refs are synced in an effect (never during render — react-hooks/refs).
  useEffect(() => {
    activeChatRef.current = activeChat;
  });

  // ==========================
  // Conversation list
  // ==========================
  const reloadChats = async () => {
    try {
      const data = await getChats({ q: query, filter });
      setChats(data.chats || []);
    } catch (e) {
      toast.error(e.message || "Failed to load chats.");
    } finally {
      setChatsLoading(false);
    }
  };

  // Debounced reload whenever search text or filter changes; the cancelled
  // flag prevents a slow earlier response from overwriting a newer one.
  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(async () => {
      try {
        const data = await getChats({ q: query, filter });
        if (!cancelled) setChats(data.chats || []);
      } catch (e) {
        if (!cancelled) toast.error(e.message || "Failed to load chats.");
      } finally {
        if (!cancelled) setChatsLoading(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [query, filter]);

  // ==========================
  // Streaming core (shared by send / edit / regenerate)
  // Returns { aborted, error } — never throws.
  // ==========================
  const runStream = async (invoke) => {
    setStreaming(true);
    liveTextRef.current = "";
    setLiveText("");
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    try {
      const final = await invoke(
        (delta) => {
          liveTextRef.current += delta;
          setLiveText(liveTextRef.current);
        },
        ctrl.signal
      );
      if (final?.chat) {
        setMessages(final.chat.messages || []);
        setActiveChat(final.chat);
      }
      return { aborted: false, error: null };
    } catch (e) {
      const aborted = e.name === "AbortError" || ctrl.signal.aborted;
      if (aborted) {
        // Server persists the partial reply with status "stopped" — show it
        // locally at once, then reconcile with the server shortly after.
        const partial = liveTextRef.current;
        setMessages((prev) =>
          prev.map((m) =>
            m.status === "streaming"
              ? { ...m, text: partial, status: "stopped" }
              : m
          )
        );
        setTimeout(() => {
          reconcile();
        }, 1500);
        return { aborted: true, error: null };
      }

      // Provider/protocol failure: server already saved the failed state.
      toast.error(e.message || "Generation failed.");
      await reconcile();
      return { aborted: false, error: e.message || "Generation failed." };
    } finally {
      setStreaming(false);
      setLiveText("");
      liveTextRef.current = "";
      abortRef.current = null;
    }
  };

  const reconcile = async () => {
    const chat = activeChatRef.current;
    if (!chat?._id) return;
    try {
      const data = await getChat(chat._id);
      setActiveChat(data.chat);
      setMessages(data.chat.messages || []);
    } catch {
      /* keep local state */
    }
  };

  const stopGeneration = () => {
    abortRef.current?.abort();
  };

  // ==========================
  // Conversation actions
  // ==========================
  const selectChat = async (id) => {
    try {
      const data = await getChat(id);
      setActiveChat(data.chat);
      setMessages(data.chat.messages || []);
      setSidebarOpen(false);
      composerRef.current?.focus();
    } catch (e) {
      toast.error(e.message || "Failed to open chat.");
    }
  };

  const newChat = async (temporary = false) => {
    if (streaming) stopGeneration();
    try {
      const data = await createChat(temporary);
      setActiveChat(data.chat);
      setMessages([]);
      setInput("");
      await reloadChats();
      setSidebarOpen(false);
      composerRef.current?.focus();
    } catch (e) {
      toast.error(e.message || "Failed to create chat.");
    }
  };

  const branchActive = async () => {
    const chat = activeChatRef.current;
    if (!chat?._id) return;
    try {
      const data = await branchChat(chat._id);
      await reloadChats();
      await selectChat(data.chat._id);
      toast.success("Branched into a new conversation.");
    } catch (e) {
      toast.error(e.message || "Failed to branch chat.");
    }
  };

  const renameChat = async (id, title) => {
    try {
      await updateChat(id, { title });
      setChats((prev) => prev.map((c) => (c._id === id ? { ...c, title } : c)));
      if (activeChatRef.current?._id === id) {
        setActiveChat((prev) => (prev ? { ...prev, title } : prev));
      }
    } catch (e) {
      toast.error(e.message || "Failed to rename chat.");
    }
  };

  const togglePin = async (id, pinned) => {
    try {
      await updateChat(id, { pinned });
      await reloadChats();
    } catch (e) {
      toast.error(e.message || "Failed to update chat.");
    }
  };

  const toggleArchive = async (id, archived) => {
    try {
      await updateChat(id, { archived });
      await reloadChats();
      toast.success(archived ? "Chat archived." : "Chat restored.");
    } catch (e) {
      toast.error(e.message || "Failed to update chat.");
    }
  };

  const removeChat = async (id) => {
    try {
      await deleteChat(id);
      if (activeChatRef.current?._id === id) {
        setActiveChat(null);
        setMessages([]);
      }
      await reloadChats();
      toast.success("Chat deleted.");
    } catch (e) {
      toast.error(e.message || "Failed to delete chat.");
    }
  };

  // ==========================
  // Message flows
  // ==========================
  const handleSend = async () => {
    const text = input.trim();
    if (!text || streaming) return;
    setInput("");

    try {
      let chat = activeChatRef.current;
      if (!chat?._id) {
        const data = await createChat(false);
        chat = data.chat;
        setActiveChat(chat);
        activeChatRef.current = chat;
        reloadChats();
      }

      const pending = {
        msgId: `local-pending-${Date.now()}`,
        role: "assistant",
        text: "",
        status: "streaming",
      };
      setMessages((prev) => [
        ...prev,
        { msgId: `local-user-${Date.now()}`, role: "user", text, status: "complete" },
        pending,
      ]);

      const { error } = await runStream((onDelta, signal) =>
        sendMessageStream(chat._id, { message: text, style }, onDelta, signal)
      );
      if (!error) reloadChats();
    } catch (e) {
      toast.error(e.message || "Failed to send message.");
    }
  };

  const handleEdit = async (msgId, newText) => {
    if (streaming) {
      toast.error("Wait for the current response to finish first.");
      throw new Error("busy");
    }
    const chat = activeChatRef.current;
    if (!chat?._id) throw new Error("No active chat.");

    const idx = messages.findIndex((m) => m.msgId === msgId);
    if (idx === -1) throw new Error("Message not found.");

    // Optimistic: keep everything up to the edit, then a fresh placeholder
    setMessages((prev) => [
      ...prev.slice(0, idx).map((m) => (m.msgId === msgId ? { ...m, text: newText } : m)),
      { msgId: `local-pending-${Date.now()}`, role: "assistant", text: "", status: "streaming" },
    ]);

    const { error } = await runStream((onDelta, signal) =>
      editMessageStream(chat._id, msgId, { text: newText, style }, onDelta, signal)
    );
    reloadChats();
    if (error) throw new Error(error);
  };

  const handleRegenerate = async (msgId) => {
    if (streaming) {
      toast.error("Wait for the current response to finish first.");
      return;
    }
    const chat = activeChatRef.current;
    if (!chat?._id) return;

    const idx = messages.findIndex((m) => m.msgId === msgId);
    if (idx === -1) return;

    setMessages((prev) => [
      ...prev.slice(0, idx),
      { msgId: `local-pending-${Date.now()}`, role: "assistant", text: "", status: "streaming" },
    ]);

    const { error } = await runStream((onDelta, signal) =>
      regenerateStream(chat._id, msgId, { style }, onDelta, signal)
    );
    if (!error) reloadChats();
  };

  const handleDeleteMessage = async (msgId) => {
    const chat = activeChatRef.current;
    if (!chat?._id || streaming) return;
    try {
      const data = await deleteMessage(chat._id, msgId);
      setMessages(data.chat.messages || []);
      setActiveChat(data.chat);
    } catch (e) {
      toast.error(e.message || "Failed to delete message.");
    }
  };

  const handleFeedback = async (msgId, value) => {
    const chat = activeChatRef.current;
    if (!chat?._id) return;
    try {
      const data = await setFeedback(chat._id, msgId, value);
      setMessages(data.chat.messages || []);
    } catch (e) {
      toast.error(e.message || "Failed to save feedback.");
    }
  };

  const handleSuggest = (text) => {
    setInput(text);
    composerRef.current?.focus();
  };

  // ==========================
  // Keyboard shortcuts
  // ==========================
  const keyRef = useRef({});
  useEffect(() => {
    keyRef.current = { newChat, stopGeneration, streaming, sidebarOpen };
  });
  useEffect(() => {
    const onKey = (e) => {
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && k === "k") {
        e.preventDefault();
        setSidebarOpen(true);
        searchRef.current?.focus();
      } else if ((e.ctrlKey || e.metaKey) && k === "n") {
        e.preventDefault();
        keyRef.current.newChat(false);
      } else if (e.key === "Escape") {
        if (keyRef.current.streaming) keyRef.current.stopGeneration();
        else if (keyRef.current.sidebarOpen) setSidebarOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // ==========================
  // Render
  // ==========================
  const sidebarProps = {
    chats,
    activeId: activeChat?._id || null,
    activeChat,
    loading: chatsLoading,
    query,
    onQueryChange: setQuery,
    filter,
    onFilterChange: setFilter,
    onSelect: selectChat,
    onNew: () => newChat(false),
    onNewTemp: () => newChat(true),
    onRename: renameChat,
    onDelete: removeChat,
    onTogglePin: togglePin,
    onToggleArchive: toggleArchive,
    onClose: () => setSidebarOpen(false),
  };

  const isActiveChatArchived = !!activeChat?.archived;

  return (
    <div className="flex h-[calc(100vh-80px)] overflow-hidden bg-bg-deep text-ink">
      {/* Desktop sidebar */}
      <div className="hidden lg:block">
        <ChatSidebar {...sidebarProps} searchRef={searchRef} />
      </div>

      {/* Mobile drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-black/60"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <div className="absolute left-0 top-0 h-full shadow-2xl">
            <ChatSidebar {...sidebarProps} />
          </div>
        </div>
      )}

      {/* Conversation pane */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-12 shrink-0 items-center gap-2 border-b border-line px-3">
          <button
            type="button"
            title="Open chat list"
            className="rounded p-1.5 text-muted hover:bg-surface-2 hover:text-ink lg:hidden"
            onClick={() => setSidebarOpen(true)}
          >
            <PanelLeft size={18} />
          </button>

          <h1 className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">
            {activeChat?.title || "New chat"}
          </h1>

          {activeChat?.temporary && (
            <span className="shrink-0 rounded border border-cyan/40 bg-cyan/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-cyan">
              Temporary
            </span>
          )}
          {isActiveChatArchived && (
            <span className="shrink-0 rounded border border-line bg-surface-2 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted">
              Archived
            </span>
          )}

          {activeChat?._id && (
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                title="Branch this conversation"
                className="rounded p-1.5 text-faint transition-colors hover:bg-surface-2 hover:text-ink"
                onClick={branchActive}
              >
                <GitBranch size={16} />
              </button>
              <button
                type="button"
                title={activeChat.pinned ? "Unpin chat" : "Pin chat"}
                className={`rounded p-1.5 transition-colors hover:bg-surface-2 ${
                  activeChat.pinned ? "text-cyan" : "text-faint hover:text-ink"
                }`}
                onClick={() => togglePin(activeChat._id, !activeChat.pinned)}
              >
                <Pin size={16} />
              </button>
              <button
                type="button"
                title={activeChat.archived ? "Unarchive chat" : "Archive chat"}
                className={`rounded p-1.5 transition-colors hover:bg-surface-2 ${
                  activeChat.archived ? "text-accent" : "text-faint hover:text-ink"
                }`}
                onClick={() => toggleArchive(activeChat._id, !activeChat.archived)}
              >
                <Archive size={16} />
              </button>
            </div>
          )}
        </header>

        <MessageList
          messages={messages}
          streaming={streaming}
          liveText={liveText}
          onSuggest={handleSuggest}
          onEdit={handleEdit}
          onRegenerate={handleRegenerate}
          onDelete={handleDeleteMessage}
          onFeedback={handleFeedback}
        />

        <Composer
          value={input}
          onChange={setInput}
          onSend={handleSend}
          onStop={stopGeneration}
          streaming={streaming}
          style={style}
          onStyleChange={setStyle}
          inputRef={composerRef}
        />
      </div>
    </div>
  );
}
