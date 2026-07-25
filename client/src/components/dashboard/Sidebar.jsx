import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Bot,
  FileText,
  Languages,
  Image,
  Mail,
  Mic,
  Settings,
  LogOut,
  Brain,
  Sparkles,
  FileBadge2,
  ChartNoAxesCombined,
} from "lucide-react";

const menuItems = [
  {
    name: "Dashboard",
    icon: LayoutDashboard,
    path: "/dashboard",
  },
  {
    name: "AI Chat",
    icon: Bot,
    path: "/dashboard/chat",
  },
  {
    name: "PDF Intelligence",
    icon: FileText,
    path: "/dashboard/pdf",
  },
  {
    name: "AI Resume Builder",
    icon: FileBadge2,
    path: "/dashboard/resume",
  },
  {
    name: "Translator",
    icon: Languages,
    path: "/dashboard/translator",
  },
  {
    name: "Image AI",
    icon: Image,
    path: "/dashboard/image",
  },
  {
    name: "Email Generator",
    icon: Mail,
    path: "/dashboard/email",
  },
  {
    name: "Voice Assistant",
    icon: Mic,
    path: "/dashboard/voice",
  },

  // Data Analyzer
  {
    name: "AI Data Analyzer",
    icon: ChartNoAxesCombined,
    path: "/dashboard/data-analyzer",
  },
];

export default function Sidebar() {
  return (
    <aside className="flex h-screen w-72 flex-col border-r border-white/10 bg-slate-950/95 backdrop-blur-xl">
      {/* Logo */}
      <div className="border-b border-white/10 p-6">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 via-cyan-500 to-violet-600 shadow-lg shadow-blue-500/30">
            <Brain size={28} className="text-white" />
          </div>

          <div>
            <h1 className="text-xl font-bold text-white">
              Ladora Nexus
            </h1>

            <p className="text-xs text-slate-400">
              Gateway to Innovation
            </p>

            <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-blue-500/10 px-2 py-1 text-[11px] text-cyan-300">
              <Sparkles size={10} />
              Pro AI Workspace
            </div>
          </div>
        </div>
      </div>

      {/* Menu */}
      <nav className="flex-1 overflow-y-auto px-5 py-6">
        <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
          Main Menu
        </p>

        <div className="space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.name}
                to={item.path}
                className={({ isActive }) =>
                  `group flex items-center gap-4 rounded-2xl px-4 py-3 transition-all duration-300 ${
                    isActive
                      ? "border border-blue-500/30 bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-lg shadow-blue-500/20"
                      : "text-slate-400 hover:translate-x-1 hover:bg-slate-900 hover:text-white"
                  }`
                }
              >
                <Icon
                  size={20}
                  className="transition-transform duration-300 group-hover:scale-110"
                />

                <span className="font-medium">
                  {item.name}
                </span>
              </NavLink>
            );
          })}
        </div>
      </nav>

      {/* Bottom */}
      <div className="border-t border-white/10 p-5">
        <div className="space-y-2">
          <button className="flex w-full items-center gap-4 rounded-2xl px-4 py-3 text-slate-400 transition-all duration-300 hover:bg-slate-900 hover:text-white">
            <Settings size={20} />
            Settings
          </button>

          <button className="flex w-full items-center gap-4 rounded-2xl px-4 py-3 text-red-400 transition-all duration-300 hover:bg-red-500/10">
            <LogOut size={20} />
            Logout
          </button>
        </div>

        <div className="mt-6 rounded-2xl border border-blue-500/20 bg-gradient-to-r from-blue-500/10 to-violet-500/10 p-4">
          <p className="text-sm font-semibold text-white">
            AI Usage
          </p>

          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-800">
            <div className="h-full w-3/4 rounded-full bg-gradient-to-r from-blue-500 to-violet-500" />
          </div>

          <p className="mt-2 text-xs text-slate-400">
            75% of your monthly AI quota used
          </p>
        </div>
      </div>
    </aside>
  );
}