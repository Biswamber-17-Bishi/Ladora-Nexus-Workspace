import { motion } from "framer-motion";
import { Brain, Zap, Globe, Lock } from "lucide-react";

import SectionHeader from "../components/shared/SectionHeader";

const highlights = [
  {
    icon: Brain,
    title: "AI-assisted by design",
    description:
      "Each module pairs a focused interface with AI support, so the tool does the heavy lifting.",
  },
  {
    icon: Zap,
    title: "Fast to switch",
    description:
      "Move between tools without losing context or rebuilding your setup each time.",
  },
  {
    icon: Globe,
    title: "For many kinds of work",
    description:
      "Useful for students, professionals, and creators working across documents, language, and data.",
  },
  {
    icon: Lock,
    title: "Secure account",
    description:
      "Sign in once with token-based authentication and keep your workspace to yourself.",
  },
];

/**
 * About / product philosophy.
 */
export default function About() {
  return (
    <section
      id="about"
      className="relative overflow-hidden border-t border-line-soft py-20 sm:py-24 lg:py-28"
    >
      <div
        className="pointer-events-none absolute -right-32 top-24 h-72 w-72 rounded-full bg-violet-500/10 blur-[110px]"
        aria-hidden="true"
      />

      <div className="ln-container relative">
        <SectionHeader
          eyebrow="About"
          title="A workspace, not a pile of tabs"
          description="Ladora Nexus is built around a simple idea: the tools you use every day should live together, feel consistent, and stay out of your way."
        />

        <div className="mt-14 grid gap-5 sm:grid-cols-2">
          {highlights.map((item, i) => {
            const Icon = item.icon;

            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ duration: 0.4, delay: i * 0.08 }}
                className="flex items-start gap-4 rounded-2xl border border-line bg-surface-1 p-5"
              >
                <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-cyan">
                  <Icon size={18} aria-hidden="true" />
                </span>

                <div className="min-w-0">
                  <h3 className="text-base font-semibold text-ink">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-6 text-muted">
                    {item.description}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
