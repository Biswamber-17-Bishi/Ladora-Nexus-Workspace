import { motion } from "framer-motion";
import { UserPlus, LayoutGrid, Sparkles } from "lucide-react";

import SectionHeader from "../components/shared/SectionHeader";

const steps = [
  {
    icon: UserPlus,
    title: "Create your account",
    description:
      "Sign up once and every module is ready behind a single secure login.",
  },
  {
    icon: LayoutGrid,
    title: "Pick a module",
    description:
      "Move between chat, documents, resumes, translation, images, email, voice, and data.",
  },
  {
    icon: Sparkles,
    title: "Work in one place",
    description:
      "Each tool shares the same workspace, so your flow stays consistent.",
  },
];

/**
 * How it works — three-step workflow.
 */
export default function Agents() {
  return (
    <section
      id="workflow"
      className="relative border-y border-line-soft bg-gradient-to-b from-accent/5 via-cyan/5 to-transparent py-20 sm:py-24 lg:py-28"
    >
      <div className="ln-container">
        <SectionHeader
          eyebrow="How it works"
          title="From sign-in to output in three steps"
          description="No setup, no context-switching — just open a module and start working."
        />

        <ol className="mt-14 grid gap-5 md:grid-cols-3">
          {steps.map((step, i) => {
            const Icon = step.icon;

            return (
              <motion.li
                key={step.title}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ duration: 0.4, delay: i * 0.1 }}
                className="relative rounded-2xl border border-line bg-surface-1 p-6"
              >
                <span className="text-xs font-semibold text-cyan">
                  {String(i + 1).padStart(2, "0")}
                </span>

                <span className="mt-4 flex h-11 w-11 items-center justify-center rounded-xl bg-surface-2 text-cyan">
                  <Icon size={20} aria-hidden="true" />
                </span>

                <h3 className="mt-4 text-lg font-semibold text-ink">
                  {step.title}
                </h3>

                <p className="mt-2 text-sm leading-6 text-muted">
                  {step.description}
                </p>
              </motion.li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
