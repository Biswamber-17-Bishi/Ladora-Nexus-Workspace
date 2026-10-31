import { useState } from "react";
import {
  Archive,
  ArchiveRestore,
  Pencil,
  Pin,
  Plus,
  Search,
  Trash2,
  X,
  Zap,
} from "lucide-react";

const relTime = (iso) => {
  if (!iso) return "";
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "now";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

const rowIcon =
  "rounded p-1 text-faint transition-colors hover:bg-line hover:text-ink";

function ChatRow({ chat, active, onSelect, onRename, onDelete, onTogglePin, onToggleArchive }) {
  const [renaming, setRenaming] = useState(false);
  const [draft, setDraft] = useState(chat.title || "New Chat");
  const [confirming, setConfirming] = useState(false);

  const commitRename = () => {
    const t = draft.trim();
    setRenaming(false);
    if (t && t !== chat.title) onRename(chat._id, t);
    else setDraft(chat.title || "New Chat");
  };

  return (
    <div
      onClick={() => onSelect(chat._id)}
      className={`group cursor-pointer rounded-lg border px-3 py-2.5 transition-colors ${
        active
          ? "border-accent/40 bg-accent/10"
          : "border-transparent hover:border-line hover:bg-surface-1"
      }`}
    >
      {renaming ? (
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value.slice(0, 120))}
          onClick={(e) => e.stopPropagation()}
          onBlur={commitRename}
          onKeyDown={(e) => {
            if (e.key === "Enter") commitRename();
            if (e.key === "Escape") {
              setDraft(chat.title || "New Chat");
              setRenaming(false);
            }
          }}
          autoFocus
          className="w-full rounded border border-accent/50 bg-bg-deep px-2 py-1 text-sm text-ink outline-none"
        />
      ) : confirming ? (
        <div
          className="flex items-center justify-between gap-2 text-xs"
          onClick={(e) => e.stopPropagation()}
        >
          <span className="text-muted">Delete this chat?</span>
          <span className="flex gap-1.5">
            <button
              type="button"
              className="rounded bg-red-600 px-2 py-1 font-medium text-white hover:bg-red-700"
              onClick={() => {
                setConfirming(false);
                onDelete(chat._id);
              }}
            >
              Delete
            </button>
            <button
              type="button"
              className="rounded border border-line px-2 py-1 text-muted hover:text-ink"
              onClick={() => setConfirming(false)}
            >
              Cancel
            </button>
          </span>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-2">
            {chat.pinned && <Pin size={12} className="shrink-0 text-cyan" />}
            <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">
              {chat.title || "New Chat"}
            </span>
            <span className="shrink-0 text-[10px] text-faint">{relTime(chat.updatedAt)}</span>
          </div>

          <div className="mt-0.5 flex items-center justify-between gap-2">
            <span className="min-w-0 flex-1 truncate text-xs text-faint group-hover:hidden">
              {chat.preview || (chat.messageCount ? `${chat.messageCount} messages` : "Empty chat")}
            </span>
            <span
              className="hidden shrink-0 items-center gap-0.5 group-hover:flex"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                title={chat.pinned ? "Unpin" : "Pin"}
                className={rowIcon}
                onClick={() => onTogglePin(chat._id, !chat.pinned)}
              >
                <Pin size={13} className={chat.pinned ? "text-cyan" : ""} />
              </button>
              <button
                type="button"
                title={chat.archived ? "Unarchive" : "Archive"}
                className={rowIcon}
                onClick={() => onToggleArchive(chat._id, !chat.archived)}
              >
                {chat.archived ? <ArchiveRestore size={13} /> : <Archive size={13} />}
              </button>
              <button
                type="button"
                title="Rename"
                className={rowIcon}
                onClick={() => setRenaming(true)}
              >
                <Pencil size={13} />
              </button>
              <button
                type="button"
                title="Delete"
                className={`${rowIcon} hover:!text-red-400`}
                onClick={() => setConfirming(true)}
              >
                <Trash2 size={13} />
              </button>
            </span>
          </div>
        </>
      )}
    </div>
  );
}

export default function ChatSidebar({
  chats,
  activeId,
  activeChat,
  loading,
  query,
  onQueryChange,
  filter,
  onFilterChange,
  onSelect,
  onNew,
  onNewTemp,
  onRename,
  onDelete,
  onTogglePin,
  onToggleArchive,
  onClose,
  searchRef,
}) {
  const pinned = filter === "all" ? chats.filter((c) => c.pinned) : [];
  const rest = filter === "all" ? chats.filter((c) => !c.pinned) : chats;

  // A temporary chat is intentionally absent from history — surface the
  // active one so the sidebar never looks broken while using it.
  const tempActive =
    activeChat && activeChat.temporary && !chats.some((c) => c._id === activeChat._id)
      ? activeChat
      : null;

  const renderRow = (c) => (
    <ChatRow
      key={c._id}
      chat={c}
      active={c._id === activeId}
      onSelect={onSelect}
      onRename={onRename}
      onDelete={onDelete}
      onTogglePin={onTogglePin}
      onToggleArchive={onToggleArchive}
    />
  );

  return (
    <aside className="flex h-full w-72 shrink-0 flex-col border-r border-line bg-bg-deep">
      <div className="flex items-center justify-between px-4 pt-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted">Chats</h2>
        <button
          type="button"
          title="Close sidebar"
          className="rounded p-1 text-muted hover:bg-surface-2 hover:text-ink lg:hidden"
          onClick={onClose}
        >
          <X size={18} />
        </button>
      </div>

      <div className="flex gap-2 px-4 pt-3">
        <button
          type="button"
          onClick={onNew}
          className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-accent px-3 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-strong"
        >
          <Plus size={16} /> New chat
        </button>
        <button
          type="button"
          title="New temporary chat — not shown in history"
          onClick={onNewTemp}
          className="flex items-center justify-center rounded-lg border border-line bg-surface-1 px-3 text-muted transition-colors hover:border-cyan/50 hover:text-cyan"
        >
          <Zap size={16} />
        </button>
      </div>

      <div className="relative px-4 pt-3">
        <Search size={14} className="pointer-events-none absolute left-7 top-1/2 -translate-y-1/2 text-faint" />
        <input
          ref={searchRef}
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Search chats…  (Ctrl+K)"
          className="w-full rounded-lg border border-line bg-surface-1 py-2 pl-8 pr-3 text-sm text-ink outline-none transition-colors placeholder:text-faint focus:border-accent/50"
        />
      </div>

      <div className="flex gap-1.5 px-4 pt-3">
        {["all", "archived"].map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => onFilterChange(f)}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              filter === f
                ? "bg-accent/15 text-accent"
                : "text-muted hover:bg-surface-1 hover:text-ink"
            }`}
          >
            {f === "all" ? "All" : "Archived"}
          </button>
        ))}
      </div>

      <div className="mt-2 flex-1 overflow-y-auto px-2 pb-4">
        {loading ? (
          <p className="px-2 py-6 text-center text-xs text-faint">Loading…</p>
        ) : chats.length === 0 && !tempActive ? (
          <p className="px-2 py-6 text-center text-xs leading-5 text-faint">
            {query
              ? `No chats match “${query}”.`
              : filter === "archived"
                ? "No archived chats."
                : "No chats yet. Start a new one!"}
          </p>
        ) : (
          <div className="flex flex-col gap-1">
            {tempActive && renderRow(tempActive)}
            {pinned.length > 0 && (
              <>
                <p className="px-2 pb-1 pt-2 text-[10px] font-bold uppercase tracking-wider text-faint">
                  Pinned
                </p>
                {pinned.map(renderRow)}
              </>
            )}
            {rest.length > 0 && pinned.length > 0 && (
              <p className="px-2 pb-1 pt-3 text-[10px] font-bold uppercase tracking-wider text-faint">
                Recent
              </p>
            )}
            {rest.map(renderRow)}
          </div>
        )}
      </div>
    </aside>
  );
}
