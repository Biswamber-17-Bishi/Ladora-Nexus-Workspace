import { useEffect, useRef } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { LogOut, ShieldCheck, X } from "lucide-react";

import LogoMark from "../brand/LogoMark";
import { useAuth } from "../../context/auth";
import { menuItems } from "./menuItems";
import { getModuleTheme } from "../../data/moduleThemes";
import Button from "../ui/Button";

function SidebarContent({ onNavigate }) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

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
          <LogoMark decorative className="h-9 w-9 shrink-0 text-ink" />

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
        <Button
          plain
          size="icon"
          variant="ghost"
          onClick={onNavigate}
          aria-label="Close navigation"
          className="shrink-0 lg:hidden"
        >
          <X size={18} />
        </Button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Workspace">
        <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-faint">
          Workspace
        </p>

        <ul className="space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const theme = getModuleTheme(item.module);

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
                        ? "border-[var(--nav-ring)] bg-[var(--nav-soft)] text-ink"
                        : "border-transparent text-muted hover:bg-surface-2 hover:text-ink",
                    ].join(" ")
                  }
                  style={{
                    "--nav-soft": theme.soft,
                    "--nav-ring": theme.ring,
                  }}
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={[
                          "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors",
                          isActive
                            ? "text-[var(--nav-accent)]"
                            : "bg-surface-2 text-faint group-hover:text-muted",
                        ].join(" ")}
                        style={{
                          "--nav-accent": theme.text,
                          background: isActive ? theme.soft : undefined,
                        }}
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
        {user?.role === "admin" && (
          <NavLink
            to="/dashboard/admin"
            onClick={onNavigate}
            className={({ isActive }) =>
              [
                "mb-1 flex items-center gap-3 rounded-lg border px-3 py-2.5 text-[13px] font-medium transition-colors",
                isActive
                  ? "border-line bg-surface-2 text-ink"
                  : "border-transparent text-muted hover:bg-surface-2 hover:text-ink",
              ].join(" ")
            }
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-faint">
              <ShieldCheck size={16} strokeWidth={1.8} />
            </span>
            <span className="min-w-0 flex-1 truncate">Administration</span>
          </NavLink>
        )}

        <Button
          plain
          size="sm"
          variant="dangerGhost"
          onClick={handleLogout}
          leftIcon={<LogOut size={16} className="transition-transform group-hover:translate-x-0.5" />}
          className="group h-auto w-full justify-start gap-3 py-2.5 text-[13px] font-medium text-muted"
        >
          Log out
        </Button>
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
  const panelRef = useRef(null);

  // Move focus into the drawer when it opens so keyboard and screen-reader
  // users land inside the dialog instead of behind the scrim.
  useEffect(() => {
    if (open) panelRef.current?.focus({ preventScroll: true });
  }, [open]);

  return (
    <>
      {/* Desktop */}
      <aside className="sticky top-0 hidden h-dvh w-[264px] shrink-0 flex-col border-r border-line bg-bg-deep/90 lg:flex">
        <SidebarContent />
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              key="sidebar-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
              onClick={onClose}
              aria-hidden="true"
            />

            <motion.aside
              key="sidebar-panel"
              ref={panelRef}
              tabIndex={-1}
              role="dialog"
              aria-modal="true"
              aria-label="Navigation menu"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", bounce: 0, duration: 0.32 }}
              className="fixed inset-y-0 left-0 z-50 flex w-[280px] max-w-[85vw] flex-col border-r border-line bg-bg-deep outline-none lg:hidden"
            >
              <SidebarContent onNavigate={onClose} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
