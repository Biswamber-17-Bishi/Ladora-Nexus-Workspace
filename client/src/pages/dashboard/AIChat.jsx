import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import toast from "react-hot-toast";
import { Archive, Download, FileDown, FileText, GitBranch, PanelLeft, Paperclip, Pin, Settings2, Upload, X } from "lucide-react";

import {
  branchChat,
  createChat,
  deleteChat,
  deleteMessage,
  editMessageStream,
  getChat,
  getChats,
  getChatSettings,
  regenerateStream,
  sendMessageStream,
  setFeedback,
  updateChat,
  uploadAttachment,
} from "../../services/chatService";

import ChatSidebar from "../../components/chat/ChatSidebar";
import MessageList from "../../components/chat/MessageList";
import Composer from "../../components/chat/Composer";
import SettingsModal from "../../components/chat/SettingsModal";
import { formatBytes } from "../../utils/format";
import { exportMarkdown, exportPdf } from "../../utils/chatExport";

// Client-side mirror of the server attachment allow-list
const ATTACH_EXTS = [".pdf", ".txt", ".md", ".markdown", ".log", ".csv", ".xlsx", ".png", ".jpg", ".jpeg", ".webp"];
const MAX_ATTACH_BYTES = 10 * 1024 * 1024;
const MAX_PENDING_FILES = 10;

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
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  // Adopt the user's saved default style once on mount
  useEffect(() => {
    let alive = true;
    getChatSettings()
      .then((d) => {
        if (alive && d.settings?.defaultStyle) setStyle(d.settings.defaultStyle);
      })
      .catch(() => {
        /* settings are optional */
      });
    return () => {
      alive = false;
    };
  }, []);
  const [streaming, setStreaming] = useState(false);
  const [liveText, setLiveText] = useState("");
  const [toolEvents, setToolEvents] = useState([]); // live tool chips this generation
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [pendingFiles, setPendingFiles] = useState([]);
  const [dragActive, setDragActive] = useState(false);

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
    setToolEvents([]);
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    try {
      const final = await invoke(
        {
          onDelta: (delta) => {
            liveTextRef.current += delta;
            setLiveText(liveTextRef.current);
          },
          onTool: (ev) => setToolEvents((prev) => [...prev, ev]),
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
      clearPending();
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
      clearPending();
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
        clearPending();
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
  // File attachments
  // ==========================
  const clearPending = () => {
    for (const f of pendingFiles) {
      if (f.previewUrl) URL.revokeObjectURL(f.previewUrl);
    }
    setPendingFiles([]);
  };

  const removePending = (localId) => {
    const target = pendingFiles.find((x) => x.id === localId);
    if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
    setPendingFiles((prev) => prev.filter((x) => x.id !== localId));
  };

  const handleFiles = async (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    const room = MAX_PENDING_FILES - pendingFiles.length;
    if (room <= 0) {
      toast.error(`Attachment limit reached (${MAX_PENDING_FILES} files).`);
      return;
    }

    // Validate before any network traffic
    const valid = [];
    for (const f of files.slice(0, room)) {
      const ext = (f.name.match(/\.[^.]+$/) || [""])[0].toLowerCase();
      if (ext === ".docx" || ext === ".doc") {
        toast.error("DOCX is not supported yet — upload PDF, TXT, CSV, XLSX or an image instead.");
        continue;
      }
      if (!ATTACH_EXTS.includes(ext)) {
        toast.error(
          `"${f.name}" has an unsupported type. Allowed: PDF, TXT, MD, CSV, XLSX, PNG, JPG, WEBP.`
        );
        continue;
      }
      if (f.size === 0) {
        toast.error(`"${f.name}" is empty.`);
        continue;
      }
      if (f.size > MAX_ATTACH_BYTES) {
        toast.error(`"${f.name}" is too large (max 10 MB).`);
        continue;
      }
      valid.push(f);
    }
    if (!valid.length) return;

    try {
      let chat = activeChatRef.current;
      if (!chat?._id) {
        chat = (await createChat(false)).chat;
        setActiveChat(chat);
        activeChatRef.current = chat;
        reloadChats();
      }
      const chatId = chat._id;

      for (const f of valid) {
        const localId = `up-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        const previewUrl = (f.type || "").startsWith("image/") ? URL.createObjectURL(f) : null;
        setPendingFiles((prev) => [
          ...prev,
          {
            id: localId,
            filename: f.name,
            size: f.size,
            mimetype: f.type,
            previewUrl,
            progress: 0,
            status: "uploading",
            error: "",
            serverId: null,
          },
        ]);

        uploadAttachment(chatId, f, (p) =>
          setPendingFiles((prev) => prev.map((x) => (x.id === localId ? { ...x, progress: p } : x)))
        )
          .then(({ attachment }) => {
            setPendingFiles((prev) =>
              prev.map((x) =>
                x.id === localId
                  ? {
                      ...x,
                      status: attachment.status,
                      error: attachment.error || "",
                      serverId: attachment.id,
                      filename: attachment.filename,
                      mimetype: attachment.mimetype || x.mimetype,
                      size: attachment.size ?? x.size,
                      progress: 100,
                    }
                  : x
              )
            );
            if (attachment.status === "failed") {
              toast.error(`${attachment.filename}: ${attachment.error || "processing failed"}`);
            }
          })
          .catch((e) => {
            setPendingFiles((prev) =>
              prev.map((x) => (x.id === localId ? { ...x, status: "failed", error: e.message } : x))
            );
            toast.error(e.message);
          });
      }
    } catch (e) {
      toast.error(e.message || "Failed to start upload.");
    }
  };

  // ==========================
  // Message flows
  // ==========================
  const handleSend = async () => {
    const text = input.trim();
    if (!text || streaming) return;
    if (pendingFiles.some((f) => f.status === "uploading")) {
      toast.error("Wait for the uploads to finish.");
      return;
    }
    const ready = pendingFiles.filter((f) => f.status === "ready" && f.serverId);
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

      const { error } = await runStream((handlers, signal) =>
        sendMessageStream(
          chat._id,
          { message: text, style, attachments: ready.map((f) => f.serverId) },
          handlers,
          signal
        )
      );
      if (!error) {
        clearPending();
        reloadChats();
      }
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

    const { error } = await runStream((handlers, signal) =>
      editMessageStream(chat._id, msgId, { text: newText, style }, handlers, signal)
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

    const { error } = await runStream((handlers, signal) =>
      regenerateStream(chat._id, msgId, { style }, handlers, signal)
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
    <div
      data-module="chat"
      className="flex h-[calc(100dvh-8rem)] min-h-0 overflow-hidden bg-bg-deep text-ink"
    >
      {/* Desktop sidebar */}
      <div className="hidden lg:block">
        <ChatSidebar {...sidebarProps} searchRef={searchRef} />
      </div>

      {/* Mobile drawer */}
      <AnimatePresence>
        {sidebarOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <motion.div
              key="chat-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setSidebarOpen(false)}
              aria-hidden="true"
            />
            <motion.div
              key="chat-panel"
              role="dialog"
              aria-modal="true"
              aria-label="Chats"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", bounce: 0, duration: 0.32 }}
              className="absolute left-0 top-0 h-full shadow-2xl"
            >
              <ChatSidebar {...sidebarProps} />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Conversation pane */}
      <div
        className="relative flex min-w-0 flex-1 flex-col"
        onDragOver={(e) => {
          if (Array.from(e.dataTransfer?.types || []).includes("Files")) {
            e.preventDefault();
            setDragActive(true);
          }
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setDragActive(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          if (e.dataTransfer?.files?.length) handleFiles(e.dataTransfer.files);
        }}
      >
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

          <div className="flex shrink-0 items-center gap-1">
            {activeChat?._id && messages.length > 0 && (
              <div className="relative">
                <button
                  type="button"
                  title="Export this conversation"
                  aria-label="Export conversation"
                  aria-expanded={exportOpen}
                  onClick={() => setExportOpen((v) => !v)}
                  className={`rounded p-1.5 transition-colors hover:bg-surface-2 ${
                    exportOpen ? "text-accent" : "text-faint hover:text-ink"
                  }`}
                >
                  <Download size={16} />
                </button>
                {exportOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-30"
                      aria-hidden="true"
                      onClick={() => setExportOpen(false)}
                    />
                    <div className="absolute right-0 z-40 mt-1 w-44 rounded-xl border border-line bg-surface-1 py-1 shadow-xl">
                      <button
                        type="button"
                        onClick={() => {
                          setExportOpen(false);
                          exportMarkdown(activeChat, messages);
                        }}
                        className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-muted transition-colors hover:bg-surface-2 hover:text-ink"
                      >
                        <FileText size={14} /> Markdown (.md)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setExportOpen(false);
                          exportPdf(activeChat, messages);
                        }}
                        className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-muted transition-colors hover:bg-surface-2 hover:text-ink"
                      >
                        <FileDown size={14} /> PDF (.pdf)
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
            <button
              type="button"
              title="Chat settings"
              aria-label="Chat settings"
              onClick={() => setSettingsOpen(true)}
              className="rounded p-1.5 text-faint transition-colors hover:bg-surface-2 hover:text-ink"
            >
              <Settings2 size={16} />
            </button>
          </div>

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

        {dragActive && (
          <div className="pointer-events-none absolute inset-x-3 top-14 bottom-3 z-20 flex items-center justify-center rounded-2xl border-2 border-dashed border-accent bg-accent/10 backdrop-blur-[1px]">
            <span className="flex items-center gap-2 rounded-lg border border-accent/40 bg-bg-deep px-4 py-2 text-sm font-semibold text-ink shadow-card">
              <Upload size={16} className="text-accent" /> Drop files to attach
            </span>
          </div>
        )}

        <MessageList
          messages={messages}
          streaming={streaming}
          liveText={liveText}
          liveToolEvents={toolEvents}
          onSuggest={handleSuggest}
          onEdit={handleEdit}
          onRegenerate={handleRegenerate}
          onDelete={handleDeleteMessage}
          onFeedback={handleFeedback}
        />

        {pendingFiles.length > 0 && (
          <div className="flex flex-wrap gap-2 border-t border-line bg-bg-deep px-4 py-2.5">
            {pendingFiles.map((f) => (
              <PendingFileChip key={f.id} file={f} onRemove={() => removePending(f.id)} />
            ))}
          </div>
        )}

        <Composer
          value={input}
          onChange={setInput}
          onSend={handleSend}
          onStop={stopGeneration}
          onFiles={handleFiles}
          streaming={streaming}
          style={style}
          onStyleChange={setStyle}
          inputRef={composerRef}
        />

        <SettingsModal
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          onSaved={(s) => {
            if (s?.defaultStyle) setStyle(s.defaultStyle);
            toast.success("Chat settings saved");
          }}
        />
      </div>
    </div>
  );
}

/** Staged upload chip: preview + progress / size / error + remove. */
function PendingFileChip({ file, onRemove }) {
  const failed = file.status === "failed";
  const uploading = file.status === "uploading";

  return (
    <div
      className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 text-xs transition-colors ${
        failed ? "border-red-500/40 bg-red-500/10" : "border-line bg-surface-1"
      }`}
      title={failed ? file.error : file.filename}
    >
      {file.previewUrl ? (
        <img
          src={file.previewUrl}
          alt=""
          className="h-9 w-9 shrink-0 rounded border border-line object-cover"
        />
      ) : (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-line bg-bg-deep text-cyan">
          <Paperclip size={14} />
        </span>
      )}

      <div className="min-w-0">
        <p className="max-w-[9rem] truncate font-medium text-ink">{file.filename}</p>
        {uploading ? (
          <div className="mt-1 flex items-center gap-1.5">
            <span className="h-1 w-16 overflow-hidden rounded-full bg-line">
              <span
                className="block h-full rounded-full bg-accent transition-[width]"
                style={{ width: `${file.progress}%` }}
              />
            </span>
            <span className="text-faint">{file.progress}%</span>
          </div>
        ) : failed ? (
          <p className="max-w-[11rem] truncate text-red-400">{file.error || "Failed"}</p>
        ) : (
          <p className="text-faint">{formatBytes(file.size)}</p>
        )}
      </div>

      <button
        type="button"
        title="Remove attachment"
        aria-label="Remove attachment"
        onClick={onRemove}
        className="shrink-0 rounded p-1 text-faint transition-colors hover:bg-line hover:text-ink"
      >
        <X size={12} />
      </button>
    </div>
  );
}
