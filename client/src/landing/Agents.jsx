import { motion } from "framer-motion";
import {
  Bot,
  FileText,
  Languages,
  Mail,
  Mic,
  Calendar,
  Image,
  Code,
  ArrowRight,
} from "lucide-react";

const workspace = [
  {
    icon: Bot,
    title: "AI Chat",
    color: "text-blue-400",
    bg: "bg-blue-500/10",
  },
  {
    icon: FileText,
    title: "PDF AI",
    color: "text-violet-400",
    bg: "bg-violet-500/10",
  },
  {
    icon: Languages,
    title: "Translator",
    color: "text-cyan-400",
    bg: "bg-cyan-500/10",
  },
  {
    icon: Mail,
    title: "Email AI",
    color: "text-green-400",
    bg: "bg-green-500/10",
  },
  {
    icon: Mic,
    title: "Voice AI",
    color: "text-orange-400",
    bg: "bg-orange-500/10",
  },
  {
    icon: Calendar,
    title: "Calendar",
    color: "text-pink-400",
    bg: "bg-pink-500/10",
  },
  {
    icon: Image,
    title: "Image AI",
    color: "text-purple-400",
    bg: "bg-purple-500/10",
  },
  {
    icon: Code,
    title: "Code AI",
    color: "text-emerald-400",
    bg: "bg-emerald-500/10",
  },
];

export default function Agents() {
  return (
    <section
      id="agents"
      className="relative py-32"
    >
      <div className="mx-auto grid max-w-7xl items-center gap-16 px-8 lg:grid-cols-2 lg:px-20">

        {/* Left */}

        <motion.div
          initial={{ opacity: 0, x: -40 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
        >
          <span className="rounded-full border border-blue-500/20 bg-blue-500/10 px-5 py-2 text-sm font-medium text-blue-300">
            Workspace
          </span>

          <h2 className="mt-6 text-4xl font-bold leading-tight text-white lg:text-5xl">
            One Dashboard.
            <br />
            Unlimited AI Possibilities.
          </h2>

          <p className="mt-8 text-lg leading-8 text-slate-400">
            Access every AI tool from a single intelligent workspace.
            Chat, analyze PDFs, generate emails, translate languages,
            create images, write code, manage notes, and organize your
            productivity without switching platforms.
          </p>

          <div className="mt-10 space-y-5">
            {[
              "One login for every AI tool",
              "Fast and distraction-free workspace",
              "Modern interface with real-time AI",
              "Designed for students and professionals",
            ].map((item) => (
              <div
                key={item}
                className="flex items-center gap-3"
              >
                <div className="h-2 w-2 rounded-full bg-blue-400" />

                <span className="text-slate-300">
                  {item}
                </span>
              </div>
            ))}
          </div>

          <button className="mt-10 flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-6 py-4 font-semibold text-white transition hover:-translate-y-1">
            Explore Workspace

            <ArrowRight size={18} />
          </button>
        </motion.div>

        {/* Right */}

        <motion.div
          initial={{ opacity: 0, x: 40 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          className="relative"
        >
          <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-8 backdrop-blur-2xl">

            <div className="mb-8 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-semibold text-white">
                  Ladora Workspace
                </h3>

                <p className="text-slate-400">
                  All AI modules together
                </p>
              </div>

              <div className="rounded-full bg-emerald-500/15 px-4 py-2 text-sm font-medium text-emerald-400">
                Online
              </div>
            </div>

            <div className="grid grid-cols-2 gap-5">
              {workspace.map((tool) => {
                const Icon = tool.icon;

                return (
                  <motion.div
                    key={tool.title}
                    whileHover={{
                      y: -6,
                      scale: 1.03,
                    }}
                    className="rounded-2xl border border-white/10 bg-slate-900/60 p-5 transition"
                  >
                    <div
                      className={`mb-4 flex h-14 w-14 items-center justify-center rounded-2xl ${tool.bg}`}
                    >
                      <Icon
                        size={24}
                        className={tool.color}
                      />
                    </div>

                    <h4 className="font-semibold text-white">
                      {tool.title}
                    </h4>
                  </motion.div>
                );
              })}
            </div>
          </div>

          <motion.div
            animate={{
              y: [0, -12, 0],
            }}
            transition={{
              duration: 4,
              repeat: Infinity,
            }}
            className="absolute -left-8 top-10 hidden rounded-2xl border border-cyan-500/20 bg-slate-900/90 px-5 py-4 backdrop-blur-xl lg:block"
          >
            <p className="text-sm text-slate-400">
              AI Requests
            </p>

            <h3 className="text-3xl font-bold text-white">
              25K+
            </h3>
          </motion.div>

          <motion.div
            animate={{
              y: [0, 12, 0],
            }}
            transition={{
              duration: 5,
              repeat: Infinity,
            }}
            className="absolute -right-8 bottom-12 hidden rounded-2xl border border-violet-500/20 bg-slate-900/90 px-5 py-4 backdrop-blur-xl lg:block"
          >
            <p className="text-sm text-slate-400">
              Productivity
            </p>

            <h3 className="text-3xl font-bold text-white">
              +98%
            </h3>
          </motion.div>

        </motion.div>

      </div>
    </section>
  );
}