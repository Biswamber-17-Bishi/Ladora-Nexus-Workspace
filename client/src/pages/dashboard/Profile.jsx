import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import {
  BadgeCheck,
  CalendarDays,
  CreditCard,
  History,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import { useAuth } from "../../context/auth";
import ProfileDetails from "../../components/profile/ProfileDetails";
import SecuritySettings from "../../components/profile/SecuritySettings";
import BillingSettings from "../../components/profile/BillingSettings";
import ActivityLog from "../../components/profile/ActivityLog";

const tabs = [
  { id: "profile", label: "Profile", icon: UserRound, Component: ProfileDetails },
  { id: "security", label: "Security", icon: ShieldCheck, Component: SecuritySettings },
  { id: "billing", label: "Subscription", icon: CreditCard, Component: BillingSettings },
  { id: "activity", label: "Activity", icon: History, Component: ActivityLog },
];

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString(undefined, {
        month: "long",
        year: "numeric",
      })
    : "—";

export default function Profile() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const tabId = searchParams.get("tab") || "profile";
  const activeTab = useMemo(
    () => tabs.find((tab) => tab.id === tabId) || tabs[0],
    [tabId]
  );
  const ActiveComponent = activeTab.Component;

  const initials = (user?.fullName || "U")
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="space-y-6 text-ink">
      {/* Identity header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-line bg-surface-1 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-accent/15 text-base font-bold text-cyan">
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : (
              initials
            )}
          </span>

          <div className="min-w-0">
            <h1 className="truncate text-xl font-semibold tracking-tight text-ink">
              {user?.fullName || "Your account"}
            </h1>
            <p className="truncate text-sm text-muted">{user?.email}</p>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] text-faint">
              <span className="inline-flex items-center gap-1">
                <CalendarDays size={12} /> Member since {formatDate(user?.createdAt)}
              </span>
              <span className="inline-flex items-center gap-1 text-emerald-300">
                <BadgeCheck size={12} />
                {user?.emailVerified ? "Email verified" : "Secure account"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Account settings"
        className="flex gap-1 overflow-x-auto rounded-2xl border border-line bg-surface-1 p-1.5"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const selected = tab.id === activeTab.id;

          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setSearchParams({ tab: tab.id })}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium transition-colors ${
                selected
                  ? "bg-cyan/10 text-cyan"
                  : "text-muted hover:bg-surface-2 hover:text-ink"
              }`}
            >
              <Icon size={15} /> {tab.label}
            </button>
          );
        })}
      </div>

      <div role="tabpanel" aria-label={activeTab.label}>
        <ActiveComponent />
      </div>
    </div>
  );
}
