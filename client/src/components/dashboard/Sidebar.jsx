import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Bot,
  FileText,
  Languages,
  Image,
  Mail,
  Mic,
  LogOut,
  FileBadge2,
  ChartNoAxesCombined,
  X,
} from "lucide-react";

import LogoMark from "../brand/LogoMark";
import { useAuth } from "../../context/AuthContext";

export const menuItems = [
  { name: "Dashboard", icon: LayoutDashboard, path: "/dashboard" },
  { name: "AI Chat", icon: Bot, path: "/dashboard/chat" },
  { name: "PDF Intelligence", icon: FileText, path: "/dashboard/pdf" },
  { name: "AI Resume Builder", icon: FileBadge2, path: "/dashboard/resume" },
  { name: "Translator", icon: Languages, path: "/dashboard/translator" },
  { name: "Image AI", icon: Image, path: "/dashboard/image" },
  { name: "Email Generator", icon: Mail, path: "/dashboard/email" },
  { name: "Voice Assistant", icon: Mic, path: "/dashboard/voice" },
  { name: "AI Data Analyzer", icon: ChartNoAxesCombined, path: "/dashboard/data-analyzer" },
];

function SidebarContent({ onNavigate }) {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <>
      {/* Brand */}
      <div className="flex items-center justify-between border-b border-line px-5 py-5">
        <NavLink
          to="/dashboard"
          onClick={onNavigate}
          className="flex min-w-0 items-center gap-3"
        >
          <LogoMark className="h-9 w-9 shrink-0 text-ink" />

          <span className="min-w-0">
            <span className="block truncate text-[17px] font-semibold tracking-tight text-ink">
              Ladora Nexus
            </span>
            <span className="mt-0.5 block text-[11px] text-faint">
              AI Workspace
            </span>
          </span>
        </NavLink>

        {/* Close (mobile only) */}
        <button
          type="button"
          onClick={onNavigate}
          aria-label="Close navigation"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-ink lg:hidden"
        >
          <X size={18} />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Workspace">
        <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-faint">
          Workspace
        </p>

        <ul className="space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <li key={item.name}>
                <NavLink
                  to={item.path}
                  end={item.path === "/dashboard"}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    [
                      "group flex items-center gap-3 rounded-lg border px-3 py-2 text-[13px] font-medium transition-colors duration-200",
                      isActive
                        ? "border-accent/30 bg-accent/10 text-ink"
                        : "border-transparent text-muted hover:bg-surface-2 hover:text-ink",
                    ].join(" ")
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={[
                          "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors",
                          isActive
                            ? "bg-accent/15 text-cyan"
                            : "bg-surface-2 text-faint group-hover:text-muted",
                        ].join(" ")}
                      >
                        <Icon size={16} strokeWidth={1.8} />
                      </span>

                      <span className="min-w-0 flex-1 truncate">
                        {item.name}
                      </span>
                    </>
                  )}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Bottom */}
      <div className="border-t border-line p-3">
        <button
          type="button"
          onClick={handleLogout}
          className="group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium text-muted transition-colors hover:bg-red-500/10 hover:text-red-300"
        >
          <LogOut size={16} className="transition group-hover:translate-x-0.5" />
          <span>Log out</span>
        </button>
      </div>
    </>
  );
}

/**
 * Dashboard sidebar.
 * - Desktop (lg+): fixed column inside MainLayout
 * - Mobile (<lg): overlay drawer, controlled via `open` / `onClose`
 */
export default function Sidebar({ open = false, onClose }) {
  return (
    <>
      {/* Desktop */}
      <aside className="sticky top-0 hidden h-screen w-[264px] shrink-0 flex-col border-r border-line bg-bg-deep/90 lg:flex">
        <SidebarContent />
      </aside>

      {/* Mobile drawer */}
      {open && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
            onClick={onClose}
            aria-hidden="true"
          />

          <aside
            role="dialog"
            aria-label="Navigation menu"
            className="fixed inset-y-0 left-0 z-50 flex w-[280px] max-w-[85vw] flex-col border-r border-line bg-bg-deep lg:hidden"
          >
            <SidebarContent onNavigate={onClose} />
          </aside>
        </>
      )}
    </>
  );
}
