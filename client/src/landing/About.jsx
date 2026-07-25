import { motion } from "framer-motion";
import {
  ShieldCheck,
  Zap,
  Globe2,
  BrainCircuit,
} from "lucide-react";

const highlights = [
  {
    icon: BrainCircuit,
    title: "AI First",
    description:
      "Every feature is designed around AI to help you work smarter, not harder.",
  },
  {
    icon: Zap,
    title: "Fast Workflow",
    description:
      "Complete multiple tasks from one dashboard without switching between apps.",
  },
  {
    icon: Globe2,
    title: "Built For Everyone",
    description:
      "Students, developers, professionals, creators, and businesses can all benefit.",
  },
  {
    icon: ShieldCheck,
    title: "Secure Platform",
    description:
      "Authentication, protected workspaces, and personal AI history for every user.",
  },
];

export default function About() {
  return (
    <section
      id="about"
      className="relative py-32"
    >
      <div className="mx-auto max-w-7xl px-8 lg:px-20">

        {/* Heading */}

        <motion.div
          initial={{ opacity: 0, y: 35 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mx-auto max-w-3xl text-center"
        >
          <span className="rounded-full border border-violet-500/20 bg-violet-500/10 px-5 py-2 text-sm font-medium text-violet-300">
            About Ladora Nexus
          </span>

          <h2 className="mt-6 text-4xl font-bold text-white md:text-5xl">
            A Gateway To Innovation
          </h2>

          <p className="mt-6 text-lg leading-8 text-slate-400">
            Ladora Nexus brings together powerful AI tools into one
            intelligent workspace. Instead of juggling multiple
            platforms, everything you need is available from a single,
            secure dashboard.
          </p>
        </motion.div>

        {/* Cards */}

        <div className="mt-20 grid gap-8 md:grid-cols-2">

          {highlights.map((item, index) => {
            const Icon = item.icon;

            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 35 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{
                  delay: index * 0.08,
                }}
                whileHover={{
                  y: -6,
                }}
                className="rounded-3xl border border-white/10 bg-white/[0.03] p-8 backdrop-blur-xl transition-all duration-300 hover:border-blue-500/30"
              >
                <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600">
                  <Icon
                    size={30}
                    className="text-white"
                  />
                </div>

                <h3 className="text-2xl font-semibold text-white">
                  {item.title}
                </h3>

                <p className="mt-5 leading-8 text-slate-400">
                  {item.description}
                </p>
              </motion.div>
            );
          })}

        </div>

        {/* Bottom Banner */}

        <motion.div
          initial={{ opacity: 0, y: 35 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mt-20 rounded-[32px] border border-white/10 bg-gradient-to-r from-blue-600/10 via-slate-900 to-violet-600/10 p-10 backdrop-blur-xl"
        >
          <div className="flex flex-col items-center justify-between gap-8 lg:flex-row">

            <div>
              <h3 className="text-3xl font-bold text-white">
                One Platform. Endless Possibilities.
              </h3>

              <p className="mt-4 max-w-2xl text-lg leading-8 text-slate-400">
                Chat with AI, summarize PDFs, generate emails, translate
                languages, create images, organize tasks, and boost your
                productivity from one intelligent workspace.
              </p>
            </div>

            <div className="text-center lg:text-right">
              <h2 className="text-5xl font-bold text-white">
                10+
              </h2>

              <p className="mt-2 text-slate-400">
                Integrated AI Modules
              </p>
            </div>

          </div>
        </motion.div>

      </div>
    </section>
  );
}