import { motion } from "framer-motion";
import {
  Bot,
  FileText,
  Languages,
  Mic,
  Send,
  Sparkles,
  Plus,
  ChartNoAxesCombined,
} from "lucide-react";

const sidebarItems = [
  { icon: Bot, label: "AI Chat", active: true },
  { icon: FileText, label: "PDF Intelligence" },
  { icon: Languages, label: "Translator" },
  { icon: ChartNoAxesCombined, label: "Data Analyzer" },
];

const quickActions = ["Summarize a PDF", "Draft an email", "Translate text"];

/**
 * Workspace preview — a stylized, ILLUSTRATIVE mock of the product UI.
 * Sample content only; it does not call any backend.
 */
export default function HeroPreview() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay: 0.15, ease: "easeOut" }}
      className="lg:col-span-5"
    >
      <div className="relative">
        {/* Window */}
        <div className="overflow-hidden rounded-2xl border border-line bg-surface-1 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.6)]">
          {/* Title bar */}
          <div className="flex items-center gap-2 border-b border-line bg-surface-2/60 px-4 py-3">
            <span className="h-2.5 w-2.5 rounded-full bg-line" aria-hidden="true" />
            <span className="h-2.5 w-2.5 rounded-full bg-line" aria-hidden="true" />
            <span className="h-2.5 w-2.5 rounded-full bg-line" aria-hidden="true" />
            <span className="ml-2 truncate text-xs text-faint">
              Ladora Nexus — Workspace
            </span>
          </div>

          <div className="flex min-h-[340px] sm:min-h-[380px]">
            {/* Sidebar */}
            <div className="hidden w-40 shrink-0 border-r border-line p-3 sm:block">
              <div className="mb-3 flex items-center justify-between px-1">
                <span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-faint">
                  Modules
                </span>
                <Plus size={12} className="text-faint" aria-hidden="true" />
              </div>

              <ul className="space-y-1">
                {sidebarItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li
                      key={item.label}
                      className={[
                        "flex items-center gap-2 rounded-md px-2 py-1.5 text-xs",
                        item.active
                          ? "bg-accent/10 font-medium text-ink"
                          : "text-muted",
                      ].join(" ")}
                    >
                      <Icon size={13} className={item.active ? "text-cyan" : ""} />
                      <span className="truncate">{item.label}</span>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Main */}
            <div className="flex min-w-0 flex-1 flex-col p-4">
              {/* Assistant turn */}
              <div className="flex gap-3">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-accent/15 text-cyan">
                  <Sparkles size={14} />
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] leading-6 text-ink">
                    I can help you summarize documents, draft emails, translate
                    text, and analyze data — all from this workspace.
                  </p>
                </div>
              </div>

              {/* User turn */}
              <div className="mt-4 flex justify-end">
                <p className="max-w-[80%] rounded-xl rounded-br-sm bg-surface-2 px-3 py-2 text-[13px] leading-6 text-muted">
                  Summarize the key points in this quarter&apos;s report.
                </p>
              </div>

              {/* Quick actions */}
              <div className="mt-4 flex flex-wrap gap-2">
                {quickActions.map((action) => (
                  <span
                    key={action}
                    className="rounded-full border border-line px-2.5 py-1 text-[11px] text-muted"
                  >
                    {action}
                  </span>
                ))}
              </div>

              {/* Composer */}
              <div className="mt-auto flex items-center gap-2 rounded-xl border border-line bg-surface-2/50 px-3 py-2.5">
                <Mic size={15} className="shrink-0 text-faint" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate text-xs text-faint">
                  Ask anything…
                </span>
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-accent text-white">
                  <Send size={12} />
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Ambient glow */}
        <div
          className="pointer-events-none absolute -inset-4 -z-10 rounded-[2rem] bg-gradient-to-br from-accent/20 via-cyan/10 to-violet-500/20 blur-2xl"
          aria-hidden="true"
        />
      </div>

      <p className="mt-3 text-center text-[11px] text-faint sm:text-left">
        Illustrative preview of the workspace.
      </p>
    </motion.div>
  );
}
