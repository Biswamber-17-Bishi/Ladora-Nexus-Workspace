import { useCallback, useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Database,
  Loader2,
  LogIn,
  MonitorSmartphone,
  ReceiptText,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import Button from "../ui/Button";
import { getAuditLog } from "../../services/userService";

const categories = [
  { id: "", label: "All" },
  { id: "auth", label: "Sign in" },
  { id: "profile", label: "Profile" },
  { id: "security", label: "Security" },
  { id: "billing", label: "Billing" },
  { id: "data", label: "Data" },
  { id: "session", label: "Sessions" },
];

const categoryIcon = {
  auth: LogIn,
  profile: UserRound,
  security: ShieldCheck,
  billing: ReceiptText,
  data: Database,
  session: MonitorSmartphone,
};

const formatDateTime = (value) =>
  value
    ? new Date(value).toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "—";

export default function ActivityLog() {
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const [entries, setEntries] = useState([]);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getAuditLog({ page, limit: 20, category });
      setEntries(data.entries || []);
      setPages(data.pages || 1);
      setTotal(data.total || 0);
    } catch (err) {
      setError(err.message || "Could not load your activity.");
    } finally {
      setLoading(false);
    }
  }, [page, category]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads the audit trail from the server on mount
    load();
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-line bg-surface-1 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-ink">Account activity</h3>
            <p className="mt-1 text-xs leading-5 text-muted">
              Every sign-in, profile edit, password change and payment on your
              account. Only you can see this history.
            </p>
          </div>
          <span className="rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-faint">
            {total} event{total === 1 ? "" : "s"}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {categories.map((item) => (
            <button
              key={item.id || "all"}
              type="button"
              onClick={() => {
                setCategory(item.id);
                setPage(1);
              }}
              aria-pressed={category === item.id}
              className={`rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors ${
                category === item.id
                  ? "border-cyan/50 bg-cyan/10 text-cyan"
                  : "border-line bg-surface-2/50 text-muted hover:text-ink"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p className="rounded-xl border border-rose-400/25 bg-rose-400/10 p-3 text-sm text-rose-100">
          {error}
        </p>
      )}

      <ol className="space-y-2">
        {loading ? (
          <li className="flex items-center gap-2 rounded-2xl border border-line bg-surface-1 p-5 text-sm text-muted">
            <Loader2 size={16} className="animate-spin" /> Loading activity…
          </li>
        ) : entries.length === 0 ? (
          <li className="rounded-2xl border border-dashed border-line p-8 text-center text-sm text-faint">
            No activity recorded for this filter yet.
          </li>
        ) : (
          entries.map((entry) => {
            const Icon = categoryIcon[entry.category] || ShieldCheck;

            return (
              <li
                key={entry.id}
                className="flex items-start gap-3 rounded-2xl border border-line bg-surface-1 p-4"
              >
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-cyan">
                  <Icon size={16} />
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-medium text-ink">
                      {entry.description || entry.action}
                    </p>
                    <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-faint">
                      {entry.category}
                    </span>
                  </div>
                  <p className="mt-0.5 font-mono text-[10px] text-faint">
                    {entry.action}
                  </p>
                  <p className="mt-1 text-[11px] text-muted">
                    {formatDateTime(entry.createdAt)}
                    {entry.ip ? ` · IP ${entry.ip}` : ""}
                  </p>
                </div>
              </li>
            );
          })
        )}
      </ol>

      {pages > 1 && (
        <div className="flex items-center justify-between gap-3">
          <Button
            plain
            size="sm"
            variant="ghost"
            disabled={page <= 1 || loading}
            onClick={() => setPage((value) => Math.max(1, value - 1))}
            leftIcon={<ChevronLeft size={14} />}
          >
            Newer
          </Button>
          <span className="text-[11px] text-faint">
            Page {page} of {pages}
          </span>
          <Button
            plain
            size="sm"
            variant="ghost"
            disabled={page >= pages || loading}
            onClick={() => setPage((value) => Math.min(pages, value + 1))}
            rightIcon={<ChevronRight size={14} />}
          >
            Older
          </Button>
        </div>
      )}
    </div>
  );
}
