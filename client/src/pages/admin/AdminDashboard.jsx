/* eslint-disable react-hooks/set-state-in-effect -- admin tables load server data when the tab or page changes. */
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Loader2,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";

import { useAuth } from "../../context/auth";
import Button from "../../components/ui/Button";
import { formatMoney } from "../../services/billingService";
import {
  getAdminOverview,
  getAdminPayments,
  getAdminSecurityEvents,
  getAdminSubscriptions,
  getAdminUsers,
} from "../../services/adminService";

const TABS = [
  { id: "users", label: "Users", icon: Users },
  { id: "subscriptions", label: "Subscriptions", icon: BadgeCheck },
  { id: "payments", label: "Payments", icon: CreditCard },
  { id: "security", label: "Security events", icon: ShieldAlert },
];

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "—";

const COLUMNS = {
  users: [
    {
      label: "User",
      render: (user) => (
        <div>
          <p className="font-medium text-ink">{user.fullName}</p>
          <p className="text-[11px] text-faint">{user.email}</p>
        </div>
      ),
    },
    { label: "Role", render: (user) => user.role },
    {
      label: "Verified",
      render: (user) => (user.emailVerified ? "Yes" : "No"),
    },
    { label: "2FA", render: (user) => (user.mfaEnabled ? "On" : "Off") },
    { label: "Joined", render: (user) => formatDate(user.createdAt) },
    { label: "Last sign-in", render: (user) => formatDate(user.lastLoginAt) },
  ],
  subscriptions: [
    { label: "User", render: (s) => s.user?.email || "—" },
    { label: "Plan", render: (s) => `${s.intervalMonths} month(s)` },
    { label: "Amount", render: (s) => formatMoney(s.amountMinor, s.currency) },
    { label: "Status", render: (s) => s.status },
    { label: "Ends", render: (s) => formatDate(s.currentPeriodEnd) },
  ],
  payments: [
    { label: "User", render: (p) => p.user?.email || "—" },
    { label: "Amount", render: (p) => formatMoney(p.amountMinor, p.currency) },
    { label: "Method", render: (p) => p.method },
    { label: "Status", render: (p) => p.status },
    { label: "Receipt", render: (p) => p.receipt || "—" },
    { label: "Date", render: (p) => formatDate(p.paidAt || p.createdAt) },
  ],
  security: [
    {
      label: "Event",
      render: (event) => (
        <div>
          <p className="font-medium text-ink">
            {event.description || event.action}
          </p>
          <p className="font-mono text-[10px] text-faint">{event.action}</p>
        </div>
      ),
    },
    { label: "User", render: (event) => event.user?.email || "—" },
    { label: "IP", render: (event) => event.ip || "—" },
    { label: "When", render: (event) => formatDate(event.createdAt) },
  ],
};

export default function AdminDashboard() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [overview, setOverview] = useState(null);
  const [tab, setTab] = useState("users");
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [data, setData] = useState({ items: [], total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isAdmin) return;
    getAdminOverview()
      .then((result) => setOverview(result.overview))
      .catch((err) => setError(err.message));
  }, [isAdmin]);

  const load = useCallback(async () => {
    if (!isAdmin) return;

    setLoading(true);
    setError("");

    try {
      let result;

      if (tab === "users") result = await getAdminUsers({ page, search });
      else if (tab === "subscriptions") result = await getAdminSubscriptions({ page });
      else if (tab === "payments") result = await getAdminPayments({ page });
      else result = await getAdminSecurityEvents({ page });

      const items =
        result.users || result.subscriptions || result.payments || result.events || [];

      setData({ items, total: result.total || 0, pages: result.pages || 1 });
    } catch (err) {
      setError(err.message || "Could not load admin data.");
    } finally {
      setLoading(false);
    }
  }, [isAdmin, tab, page, search]);

  useEffect(() => {
    load();
  }, [load]);

  if (!isAdmin) {
    return (
      <div className="rounded-2xl border border-line bg-surface-1 p-8 text-center">
        <ShieldAlert size={28} className="mx-auto text-rose-300" />
        <h1 className="mt-3 text-lg font-semibold text-ink">Admins only</h1>
        <p className="mt-1 text-sm text-muted">
          Your account does not have access to administration.
        </p>
      </div>
    );
  }

  const stats = overview
    ? [
        { label: "Users", value: overview.totalUsers, icon: Users },
        { label: "Verified users", value: overview.verifiedUsers, icon: BadgeCheck },
        { label: "Active subscriptions", value: overview.activeSubscriptions, icon: CreditCard },
        { label: "Expired subscriptions", value: overview.expiredSubscriptions, icon: Activity },
        { label: "Paid payments", value: overview.paidPayments, icon: Wallet },
        { label: "Collected", value: formatMoney(overview.paidTotalMinor, "INR"), icon: Wallet },
        { label: "Refunded", value: formatMoney(overview.refundedTotalMinor, "INR"), icon: RefreshCw },
        { label: "Security events (7d)", value: overview.securityEventsLast7Days, icon: ShieldAlert },
      ]
    : [];

  const columns = COLUMNS[tab];

  return (
    <div className="space-y-5 text-ink">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-amber-400/25 bg-amber-400/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-amber-200">
            <ShieldCheck size={13} /> Administration
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink">
            Admin dashboard
          </h1>
          <p className="mt-1 text-sm text-muted">
            Users, subscriptions, payments and security events.
          </p>
        </div>

        <Button
          plain
          size="sm"
          variant="secondary"
          onClick={() => {
            getAdminOverview()
              .then((result) => setOverview(result.overview))
              .catch((err) => setError(err.message));
            load();
          }}
          leftIcon={<RefreshCw size={14} />}
        >
          Refresh
        </Button>
      </div>

      {/* Overview */}
      {stats.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="rounded-2xl border border-line bg-surface-1 p-4"
              >
                <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-wide text-faint">
                  <Icon size={13} /> {stat.label}
                </div>
                <p className="mt-2 text-2xl font-bold tracking-tight text-ink">
                  {stat.value}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {/* Tabs + search */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-1 flex-wrap gap-1 rounded-2xl border border-line bg-surface-1 p-1.5">
          {TABS.map((item) => {
            const Icon = item.icon;
            const selected = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setPage(1);
                }}
                aria-pressed={selected}
                className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition-colors ${
                  selected
                    ? "bg-cyan/10 text-cyan"
                    : "text-muted hover:bg-surface-2 hover:text-ink"
                }`}
              >
                <Icon size={14} /> {item.label}
              </button>
            );
          })}
        </div>

        {tab === "users" && (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              setPage(1);
              setSearch(searchInput.trim());
            }}
            className="flex items-center gap-2"
          >
            <div className="flex h-10 items-center gap-2 rounded-xl border border-line bg-surface-2 px-3">
              <Search size={14} className="text-faint" />
              <input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search name or email"
                aria-label="Search users"
                className="w-44 bg-transparent text-xs text-ink outline-none placeholder:text-faint"
              />
            </div>
          </form>
        )}
      </div>

      {error && (
        <p className="rounded-xl border border-rose-400/25 bg-rose-400/10 p-3 text-sm text-rose-100">
          {error}
        </p>
      )}

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-line bg-surface-1">
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 text-xs text-faint">
          <span>
            {data.total} record{data.total === 1 ? "" : "s"}
          </span>
          <span>
            Page {page} of {data.pages}
          </span>
        </div>

        {loading ? (
          <div className="flex items-center gap-2 p-8 text-sm text-muted">
            <Loader2 size={16} className="animate-spin" /> Loading…
          </div>
        ) : data.items.length === 0 ? (
          <div className="p-8 text-center text-sm text-faint">No records yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="bg-bg-deep/40 text-[10px] uppercase tracking-wide text-faint">
                <tr>
                  {columns.map((column) => (
                    <th key={column.label} className="px-4 py-2.5 font-medium">
                      {column.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.items.map((item) => (
                  <tr
                    key={item.id}
                    className="border-t border-line/60 text-muted transition-colors hover:bg-surface-2/40"
                  >
                    {columns.map((column) => (
                      <td key={column.label} className="px-4 py-3">
                        {column.render(item)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {data.pages > 1 && (
          <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3">
            <Button
              plain
              size="sm"
              variant="ghost"
              disabled={page <= 1 || loading}
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              leftIcon={<ChevronLeft size={14} />}
            >
              Previous
            </Button>
            <Button
              plain
              size="sm"
              variant="ghost"
              disabled={page >= data.pages || loading}
              onClick={() => setPage((value) => Math.min(data.pages, value + 1))}
              rightIcon={<ChevronRight size={14} />}
            >
              Next
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
