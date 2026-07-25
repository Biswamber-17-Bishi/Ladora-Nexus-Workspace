import { motion } from "framer-motion";
import {
  Bot,
  FileText,
  Languages,
  Image,
  Mail,
  Mic,
  Sparkles,
  ArrowRight,
} from "lucide-react";

import Sidebar from "../../components/dashboard/Sidebar";
import Topbar from "../../components/dashboard/Topbar";

const modules = [
  {
    title: "AI Chat",
    icon: Bot,
    color: "text-cyan-400",
    desc: "Chat with Gemini AI.",
  },
  {
    title: "PDF Intelligence",
    icon: FileText,
    color: "text-orange-400",
    desc: "Ask questions from PDFs.",
  },
  {
    title: "Translator",
    icon: Languages,
    color: "text-green-400",
    desc: "Translate into multiple languages.",
  },
  {
    title: "Image AI",
    icon: Image,
    color: "text-pink-400",
    desc: "Generate AI-powered images.",
  },
  {
    title: "Email Generator",
    icon: Mail,
    color: "text-yellow-400",
    desc: "Create professional emails instantly.",
  },
  {
    title: "Voice Assistant",
    icon: Mic,
    color: "text-violet-400",
    desc: "Speak naturally with AI.",
  },
];

export default function DashboardPage() {
  return (
    <div className="flex min-h-screen bg-slate-950 text-white">

      <Sidebar />

      <div className="flex flex-1 flex-col overflow-hidden">

        <Topbar />

        <main className="flex-1 overflow-y-auto p-8">

          {/* Hero */}

          <motion.div
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-3xl border border-white/10 bg-gradient-to-r from-blue-600/10 via-slate-900 to-violet-600/10 p-10 backdrop-blur-xl"
          >
            <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-center">

              <div>

                <div className="inline-flex items-center gap-2 rounded-full bg-blue-500/10 px-4 py-2 text-sm text-blue-300">
                  <Sparkles size={16} />
                  AI Workspace
                </div>

                <h1 className="mt-6 text-5xl font-bold">
                  Welcome to
                  <br />
                  Ladora Nexus
                </h1>

                <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-400">
                  Your intelligent productivity platform powered by
                  Gemini AI. Access all AI tools from one modern dashboard.
                </p>

              </div>

              <div className="rounded-2xl border border-blue-500/20 bg-blue-500/10 p-8 text-center">

                <div className="text-5xl font-bold text-blue-400">
                  6+
                </div>

                <div className="mt-2 text-slate-300">
                  AI Modules Ready
                </div>

              </div>

            </div>
          </motion.div>

          {/* Quick Modules */}

          <div className="mt-12">

            <h2 className="mb-6 text-2xl font-bold">
              AI Workspace
            </h2>

            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">

              {modules.map((module, index) => {
                const Icon = module.icon;

                return (
                  <motion.div
                    key={module.title}
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.08 }}
                    whileHover={{ y: -6 }}
                    className="group cursor-pointer rounded-3xl border border-white/10 bg-white/[0.03] p-7 backdrop-blur-xl transition"
                  >
                    <div
                      className={`mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-900 ${module.color}`}
                    >
                      <Icon size={28} />
                    </div>

                    <h3 className="text-xl font-semibold">
                      {module.title}
                    </h3>

                    <p className="mt-3 leading-7 text-slate-400">
                      {module.desc}
                    </p>

                    <div className="mt-6 flex items-center gap-2 text-blue-400 opacity-0 transition group-hover:opacity-100">
                      Open Module
                      <ArrowRight size={18} />
                    </div>

                  </motion.div>
                );
              })}

            </div>

          </div>

          {/* Stats */}

          <div className="mt-12 grid gap-6 md:grid-cols-3">

            <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-8">
              <h3 className="text-slate-400">
                AI Conversations
              </h3>

              <p className="mt-3 text-4xl font-bold">
                0
              </p>
            </div>

            <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-8">
              <h3 className="text-slate-400">
                PDFs Processed
              </h3>

              <p className="mt-3 text-4xl font-bold">
                0
              </p>
            </div>

            <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-8">
              <h3 className="text-slate-400">
                Images Generated
              </h3>

              <p className="mt-3 text-4xl font-bold">
                0
              </p>
            </div>

          </div>

        </main>

      </div>

    </div>
  );
}