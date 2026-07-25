import {
  Bell,
  Search,
  Sparkles,
  UserCircle2,
} from "lucide-react";

export default function Topbar() {
  const hour = new Date().getHours();

  const greeting =
    hour < 12
      ? "Good Morning"
      : hour < 18
      ? "Good Afternoon"
      : "Good Evening";

  return (
    <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-white/10 bg-slate-950/80 px-8 backdrop-blur-2xl">
      {/* Left */}
      <div>
        <h2 className="text-3xl font-bold text-white">
          Dashboard
        </h2>

        <p className="mt-1 text-sm text-slate-400">
          {greeting}, welcome back to your AI workspace.
        </p>
      </div>

      {/* Right */}
      <div className="flex items-center gap-4">
        {/* Search */}
        <div className="hidden items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 transition-all duration-300 hover:border-blue-500/40 md:flex">
          <Search
            size={18}
            className="text-slate-400"
          />

          <input
            type="text"
            placeholder="Search anything..."
            className="w-60 bg-transparent text-sm text-white placeholder:text-slate-500 focus:outline-none"
          />

          <span className="rounded-lg border border-white/10 px-2 py-1 text-[10px] text-slate-500">
            Ctrl K
          </span>
        </div>

        {/* AI Badge */}
        <div className="hidden items-center gap-2 rounded-2xl border border-blue-500/20 bg-gradient-to-r from-blue-600/10 to-violet-600/10 px-4 py-3 text-cyan-300 lg:flex">
          <Sparkles
            size={18}
            className="animate-pulse"
          />

          <span className="text-sm font-semibold">
            Gemini AI Online
          </span>
        </div>

        {/* Notification */}
        <button className="relative flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/5 transition-all duration-300 hover:border-blue-500/30 hover:bg-white/10">
          <Bell
            size={20}
            className="text-slate-300"
          />

          <span className="absolute right-3 top-3 h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-slate-950" />
        </button>

        {/* User */}
        <button className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-3 py-2 transition-all duration-300 hover:border-blue-500/30 hover:bg-white/10">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-r from-blue-600 via-cyan-500 to-violet-600 shadow-lg shadow-blue-500/30">
            <UserCircle2
              size={24}
              className="text-white"
            />
          </div>

          <div className="hidden text-left lg:block">
            <p className="text-sm font-semibold text-white">
              Ladora User
            </p>

            <p className="text-xs text-slate-400">
              AI Workspace
            </p>
          </div>
        </button>
      </div>
    </header>
  );
}