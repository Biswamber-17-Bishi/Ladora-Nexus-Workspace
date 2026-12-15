import { useLocation } from "react-router-dom";
import { Menu, LogOut } from "lucide-react";

import { useAuth } from "../../context/auth";
import { menuItems } from "./menuItems";
import Button from "../ui/Button";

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
      <Button
        plain
        size="iconMd"
        variant="ghost"
        onClick={onMenuClick}
        aria-label="Open navigation menu"
        className="shrink-0 border border-line lg:hidden"
      >
        <Menu size={20} />
      </Button>

      {/* Title — a label, not a second <h1> (each page owns its heading) */}
      <div className="min-w-0 flex-1">
        <p className="truncate text-lg font-semibold tracking-tight text-ink sm:text-xl">
          {title}
        </p>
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

        <Button
          plain
          size="icon"
          variant="dangerGhost"
          onClick={logout}
          aria-label="Log out"
          className="shrink-0 text-muted"
        >
          <LogOut size={18} />
        </Button>
      </div>
    </header>
  );
}
