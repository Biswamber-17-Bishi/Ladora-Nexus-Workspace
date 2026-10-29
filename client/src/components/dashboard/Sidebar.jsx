import { NavLink, useNavigate } from "react-router-dom";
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
  Sparkles,
  FileBadge2,
  ChartNoAxesCombined,
  ChevronRight,
} from "lucide-react";

import ladoraLogo from "../../assets/branding/ladora-nexus-logo.png";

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
  {
    name: "AI Data Analyzer",
    icon: ChartNoAxesCombined,
    path: "/dashboard/data-analyzer",
  },
];

export default function Sidebar() {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    navigate("/login");
  };

  return (
    <aside
      className="
        sticky top-0 hidden h-screen w-[285px] shrink-0
        flex-col border-r border-white/[0.07]
        bg-[#070b17]/90 backdrop-blur-2xl
        lg:flex
      "
    >
      {/* ============================= */}
      {/* Brand */}
      {/* ============================= */}

      <div className="border-b border-white/[0.07] px-5 py-5">
        <NavLink
          to="/dashboard"
          className="group flex items-center gap-3"
        >
          <div
            className="
              relative flex h-[58px] w-[58px] shrink-0
              items-center justify-center overflow-hidden
              rounded-2xl border border-white/10
              bg-white shadow-[0_0_35px_rgba(59,130,246,0.12)]
              transition duration-300
              group-hover:scale-[1.03]
            "
          >
            <img
              src={ladoraLogo}
              alt="Ladora Nexus"
              className="h-full w-full object-contain p-1"
            />
          </div>

          <div className="min-w-0">
            <h1 className="truncate text-[19px] font-bold tracking-tight text-white">
              Ladora Nexus
            </h1>

            <p className="mt-0.5 text-[11px] tracking-wide text-slate-500">
              Gateway to Innovation
            </p>

            <div className="mt-2 flex items-center gap-1.5 text-[10px] font-medium text-cyan-300">
              <Sparkles size={11} />

              <span>AI Intelligence Workspace</span>
            </div>
          </div>
        </NavLink>
      </div>

      {/* ============================= */}
      {/* Navigation */}
      {/* ============================= */}

      <nav className="flex-1 overflow-y-auto px-3 py-5">
        <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-600">
          Workspace
        </p>

        <div className="space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.name}
                to={item.path}
                end={item.path === "/dashboard"}
                className={({ isActive }) =>
                  `
                  group relative flex items-center gap-3
                  rounded-xl px-3 py-[10px]
                  text-[13px] font-medium
                  transition-all duration-200

                  ${
                    isActive
                      ? `
                        border border-blue-400/20
                        bg-gradient-to-r
                        from-blue-500/15
                        via-indigo-500/10
                        to-violet-500/10
                        text-white
                        shadow-[inset_0_1px_0_rgba(255,255,255,0.04),0_8px_30px_rgba(37,99,235,0.08)]
                      `
                      : `
                        border border-transparent
                        text-slate-400
                        hover:border-white/[0.06]
                        hover:bg-white/[0.035]
                        hover:text-slate-100
                      `
                  }
                  `
                }
              >
                {({ isActive }) => (
                  <>
                    {/* Active line */}

                    {isActive && (
                      <span className="absolute -left-3 h-6 w-[3px] rounded-r-full bg-gradient-to-b from-cyan-400 via-blue-500 to-violet-500 shadow-[0_0_12px_rgba(59,130,246,0.8)]" />
                    )}

                    {/* Icon */}

                    <div
                      className={`
                        flex h-8 w-8 shrink-0 items-center
                        justify-center rounded-lg
                        transition-all duration-200

                        ${
                          isActive
                            ? "bg-blue-500/10 text-cyan-300"
                            : "bg-white/[0.025] text-slate-500 group-hover:text-slate-200"
                        }
                      `}
                    >
                      <Icon size={17} strokeWidth={1.8} />
                    </div>

                    <span className="flex-1 truncate">
                      {item.name}
                    </span>

                    <ChevronRight
                      size={14}
                      className={`
                        transition-all duration-200

                        ${
                          isActive
                            ? "translate-x-0 text-slate-500 opacity-100"
                            : "-translate-x-1 text-slate-600 opacity-0 group-hover:translate-x-0 group-hover:opacity-100"
                        }
                      `}
                    />
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>

      {/* ============================= */}
      {/* Bottom Area */}
      {/* ============================= */}

      <div className="border-t border-white/[0.07] p-3">
        {/* AI Status */}

        <div
          className="
            mb-3 rounded-2xl border border-cyan-400/10
            bg-gradient-to-br
            from-blue-500/[0.07]
            via-transparent
            to-violet-500/[0.07]
            p-3
          "
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-slate-200">
                Ladora AI
              </p>

              <p className="mt-0.5 text-[10px] text-slate-500">
                Systems operational
              </p>
            </div>

            <div className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-400/10 bg-emerald-400/[0.06]">
              <Sparkles
                size={15}
                className="text-emerald-400"
              />

              <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
            </div>
          </div>
        </div>

        {/* Settings */}

        <button
          type="button"
          className="
            group flex w-full items-center gap-3
            rounded-xl px-3 py-2.5
            text-[13px] font-medium text-slate-500
            transition
            hover:bg-white/[0.035]
            hover:text-white
          "
        >
          <Settings
            size={17}
            className="transition group-hover:rotate-45"
          />

          <span>Settings</span>
        </button>

        {/* Logout */}

        <button
          type="button"
          onClick={handleLogout}
          className="
            group mt-1 flex w-full items-center gap-3
            rounded-xl px-3 py-2.5
            text-[13px] font-medium text-slate-500
            transition
            hover:bg-red-500/[0.06]
            hover:text-red-300
          "
        >
          <LogOut
            size={17}
            className="transition group-hover:translate-x-0.5"
          />

          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}