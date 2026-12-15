import { motion } from "framer-motion";
import { MessageCircle, FileText, Mail } from "lucide-react";

import SectionHeader from "../components/shared/SectionHeader";
import ButtonLink from "../components/ui/ButtonLink";

const ways = [
  {
    icon: MessageCircle,
    title: "Product questions",
    description: "Start a chat in the AI Chat module to see how the workspace feels.",
  },
  {
    icon: FileText,
    title: "Working with documents",
    description: "Upload a PDF in PDF Intelligence to test summaries and Q&A.",
  },
  {
    icon: Mail,
    title: "Account access",
    description: "Sign in anytime to return to your workspace and saved work.",
  },
];

/**
 * Contact / support section.
 */
export default function Contact() {
  return (
    <section id="contact" className="relative border-t border-line-soft py-20 sm:py-24 lg:py-28">
      <div className="ln-container">
        <SectionHeader
          eyebrow="Get started"
          title="See how the workspace fits your work"
          description="The quickest way to understand Ladora Nexus is to open a module and try it with your own content."
        />

        <div className="mt-14 grid gap-5 sm:grid-cols-3">
          {ways.map((way, i) => {
            const Icon = way.icon;

            return (
              <motion.div
                key={way.title}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ duration: 0.4, delay: i * 0.08 }}
                className="rounded-2xl border border-line bg-surface-1 p-5"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-surface-2 text-cyan">
                  <Icon size={18} aria-hidden="true" />
                </span>

                <h3 className="mt-4 text-base font-semibold text-ink">
                  {way.title}
                </h3>

                <p className="mt-2 text-sm leading-6 text-muted">
                  {way.description}
                </p>
              </motion.div>
            );
          })}
        </div>

        <div className="relative mt-14 overflow-hidden rounded-3xl border border-line bg-gradient-to-br from-accent/10 via-cyan/5 to-violet-500/10 px-6 py-10 text-center sm:px-10">
          <div
            className="pointer-events-none absolute -top-24 left-1/2 h-48 w-96 -translate-x-1/2 rounded-full bg-cyan/10 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative">
            <h3 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              Start in less than a minute
            </h3>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-muted">
              Create your free account and bring every module into one secure
              workspace.
            </p>

            <div className="mt-7 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <ButtonLink to="/register" size="lg">
                Create a free account
              </ButtonLink>

              <ButtonLink to="/login" size="lg" variant="secondary">
                Sign in
              </ButtonLink>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
