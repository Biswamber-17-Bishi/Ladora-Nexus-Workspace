import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Bot,
  FileText,
  Languages,
  Image,
  Mail,
  Mic,
  FileBadge2,
  ChartNoAxesCombined,
  Sparkles,
  ArrowRight,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

const modules = [
  { title: "AI Chat", icon: Bot, color: "text-cyan", desc: "Brainstorm, write, and problem-solve with an AI assistant.", path: "/dashboard/chat" },
  { title: "PDF Intelligence", icon: FileText, color: "text-orange-400", desc: "Ask questions and pull insights from your documents.", path: "/dashboard/pdf" },
  { title: "Resume Builder", icon: FileBadge2, color: "text-blue-400", desc: "Build and refine resumes with AI-powered guidance.", path: "/dashboard/resume" },
  { title: "Translator", icon: Languages, color: "text-green-400", desc: "Translate text while keeping meaning and context intact.", path: "/dashboard/translator" },
  { title: "Image AI", icon: Image, color: "text-pink-400", desc: "Generate visuals and creative assets on demand.", path: "/dashboard/image" },
  { title: "Email Generator", icon: Mail, color: "text-yellow-400", desc: "Draft professional emails and replies in seconds.", path: "/dashboard/email" },
  { title: "Voice Assistant", icon: Mic, color: "text-violet-400", desc: "Speak naturally and turn conversation into output.", path: "/dashboard/voice" },
  { title: "Data Analyzer", icon: ChartNoAxesCombined, color: "text-emerald-400", desc: "Upload data to chart, summarize, and ask questions.", path: "/dashboard/data-analyzer" },
];

export default function DashboardPage() {
  const { user } = useAuth();
  const name = user?.fullName || user?.name || "there";

  return (
    <div className="space-y-10">
      {/* Welcome */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="rounded-2xl border border-line bg-surface-1 p-6 sm:p-8"
      >
        <span className="inline-flex items-center gap-2 rounded-full border border-accent/25 bg-accent/10 px-3 py-1 text-xs font-medium text-cyan">
          <Sparkles size={14} />
          AI Workspace
        </span>

        <h2 className="mt-5 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Welcome back, {name}
        </h2>

        <p className="mt-4 max-w-2xl text-base leading-7 text-muted">
          Everything you work on lives here — chat, documents, resumes,
          translations, images, email, voice, and data analysis, connected in
          one secure workspace.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to="/dashboard/chat"
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-accent-strong px-5 text-sm font-semibold text-white transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Start chatting
            <ArrowRight size={16} />
          </Link>
          <Link
            to="/dashboard/pdf"
            className="inline-flex h-11 items-center gap-2 rounded-lg border border-line px-5 text-sm font-semibold text-ink transition-colors hover:bg-surface-2"
          >
            Upload a document
          </Link>
        </div>
      </motion.section>

      {/* Modules */}
      <section aria-labelledby="modules-heading">
        <h2 id="modules-heading" className="mb-5 text-xl font-semibold text-ink">
          Your modules
        </h2>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {modules.map((module, index) => {
            const Icon = module.icon;

            return (
              <motion.div
                key={module.title}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: index * 0.04 }}
              >
                <Link
                  to={module.path}
                  className="group flex h-full flex-col rounded-2xl border border-line bg-surface-1 p-5 transition-colors duration-200 hover:border-accent/40 hover:bg-surface-2"
                >
                  <span
                    className={`mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-surface-2 ${module.color}`}
                  >
                    <Icon size={20} />
                  </span>

                  <h3 className="text-base font-semibold text-ink">
                    {module.title}
                  </h3>

                  <p className="mt-2 flex-1 text-sm leading-6 text-muted">
                    {module.desc}
                  </p>

                  <span className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-cyan opacity-80 transition group-hover:opacity-100">
                    Open module
                    <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
