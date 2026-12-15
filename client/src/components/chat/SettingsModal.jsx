import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

import Button from "../ui/Button";
import { getChatSettings, updateChatSettings } from "../../services/chatService";

const STYLE_OPTIONS = [
  { value: "standard", label: "Standard" },
  { value: "concise", label: "Concise" },
  { value: "detailed", label: "Detailed" },
  { value: "friendly", label: "Friendly" },
];

const MAX_INSTRUCTIONS = 1000;

const Kbd = ({ children }) => (
  <span className="rounded border border-line bg-surface-2 px-1 py-0.5 font-mono text-[10px] text-muted">
    {children}
  </span>
);

/**
 * Personalization modal: default response style + custom instructions.
 * Saved server-side per user (separate ChatSettings collection) and applied
 * to every future reply; loaded fresh each time the modal opens.
 */
export default function SettingsModal({ open, onClose, onSaved }) {
  const dialogRef = useRef(null);
  const closeRef = useRef(onClose);
  const [settings, setSettings] = useState(null); // null = not loaded yet
  const [fetchTick, setFetchTick] = useState(0); // manual retry trigger
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [defaultStyle, setDefaultStyle] = useState("standard");
  const [customInstructions, setCustomInstructions] = useState("");

  useEffect(() => {
    if (!open) return;
    let alive = true;
    getChatSettings()
      .then((d) => {
        if (alive) {
          setError("");
          setSettings(d.settings || {});
          setDefaultStyle(d.settings?.defaultStyle || "standard");
          setCustomInstructions(d.settings?.customInstructions || "");
        }
      })
      .catch((e) => {
        if (alive) setError(e.message || "Failed to load settings.");
      });
    return () => {
      alive = false;
    };
  }, [open, fetchTick]);

  const loading = !settings && !error;

  // Escape closes; body scroll is locked while the modal is open.
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;

    const onKey = (e) => {
      if (e.key === "Escape") closeRef.current?.();
    };

    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus({ preventScroll: true });

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      const d = await updateChatSettings({ defaultStyle, customInstructions });
      onSaved?.(d.settings);
      onClose?.();
    } catch (e) {
      setError(e.message || "Failed to save settings.");
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Chat settings"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-lg rounded-2xl border border-line bg-surface-1 p-5 shadow-xl outline-none"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-ink">Chat settings</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="rounded p-1 text-faint hover:text-ink"
          >
            <X size={16} />
          </button>
        </div>

        {!settings && error ? (
          <div className="py-4 text-center text-sm text-red-400">
            {error}{" "}
            <button
              type="button"
              onClick={() => setFetchTick((t) => t + 1)}
              className="underline hover:text-red-300"
            >
              Retry
            </button>
          </div>
        ) : loading ? (
          <p className="py-6 text-center text-sm text-faint">Loading…</p>
        ) : (
          <div className="space-y-4">
            <div>
              <label
                htmlFor="settings-style"
                className="mb-1.5 block text-xs font-semibold text-muted"
              >
                Default response style
              </label>
              <select
                id="settings-style"
                value={defaultStyle}
                onChange={(e) => setDefaultStyle(e.target.value)}
                className="w-full rounded-lg border border-line bg-surface-2 px-2.5 py-2 text-sm text-ink outline-none focus:border-accent/50 focus:ring-2 focus:ring-accent/25"
              >
                {STYLE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[11px] leading-4 text-faint">
                Preselected in the composer; you can still switch per message.
              </p>
            </div>

            <div>
              <label
                htmlFor="settings-instructions"
                className="mb-1.5 block text-xs font-semibold text-muted"
              >
                Custom instructions
              </label>
              <textarea
                id="settings-instructions"
                value={customInstructions}
                maxLength={MAX_INSTRUCTIONS}
                onChange={(e) => setCustomInstructions(e.target.value)}
                rows={4}
                placeholder="e.g. Address me as Rahul, keep answers under 150 words, always show code with comments."
                className="w-full resize-none rounded-lg border border-line bg-surface-2 px-2.5 py-2 text-sm leading-5 text-ink outline-none placeholder:text-faint focus:border-accent/50 focus:ring-2 focus:ring-accent/25"
              />
              <p className="mt-1 text-right text-[11px] text-faint">
                {customInstructions.length}/{MAX_INSTRUCTIONS}
              </p>
              <p className="text-[11px] leading-4 text-faint">
                Appended to the assistant&apos;s guidance on every reply, in every chat.
              </p>
            </div>
          </div>
        )}

        {settings && error && <p className="mt-3 text-xs text-red-400">{error}</p>}

        <div className="mt-4 border-t border-line pt-3">
          <h3 className="mb-2 text-xs font-semibold text-muted">Keyboard shortcuts</h3>
          <ul className="space-y-1.5 text-[11.5px] text-faint">
            <li>
              <Kbd>Ctrl</Kbd> + <Kbd>K</Kbd> — focus chat search
            </li>
            <li>
              <Kbd>Ctrl</Kbd> + <Kbd>N</Kbd> — new chat
            </li>
            <li>
              <Kbd>Esc</Kbd> — stop generating (or close the sidebar)
            </li>
            <li>
              <Kbd>Enter</Kbd> — send · <Kbd>Shift</Kbd> + <Kbd>Enter</Kbd> — new line
            </li>
          </ul>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2">
          <Button size="sm" variant="secondary" plain onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" onClick={save} disabled={loading || saving}>
            {saving ? "Saving…" : "Save"}
          </Button>
        </div>
      </div>
    </div>
  );
}
