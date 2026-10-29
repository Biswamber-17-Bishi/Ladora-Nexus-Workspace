import { useLocation } from "react-router-dom";
import { Menu, LogOut } from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { menuItems } from "./menuItems";

const greetings = [
  "Good morning",
  "Good afternoon",
  "Good evening",
];

export default function Topbar({ onMenuClick }) {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();

  const current = menuItems.find((item) => item.path === pathname);
  const title = current?.name || "Dashboard";

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? greetings[0] : hour < 18 ? greetings[1] : greetings[2];

  const name = user?.name || user?.fullName || "there";
  const initials = name
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-line bg-bg/90 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
      {/* Mobile menu */}
      <button
        type="button"
        onClick={onMenuClick}
        aria-label="Open navigation menu"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-line text-muted transition-colors hover:bg-surface-2 hover:text-ink lg:hidden"
      >
        <Menu size={20} />
      </button>

      {/* Title */}
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-lg font-semibold text-ink sm:text-xl">
          {title}
        </h1>
        <p className="hidden truncate text-xs text-muted sm:block">
          {greeting}, {name}
        </p>
      </div>

      {/* User */}
      <div className="flex shrink-0 items-center gap-2">
        <span
          className="flex h-9 w-9 items-center justify-center rounded-full bg-accent/15 text-xs font-semibold text-cyan"
          aria-hidden="true"
        >
          {initials || "U"}
        </span>

        <button
          type="button"
          onClick={logout}
          aria-label="Log out"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-red-500/10 hover:text-red-300"
        >
          <LogOut size={18} />
        </button>
      </div>
    </header>
  );
}
