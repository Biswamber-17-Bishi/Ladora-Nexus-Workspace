import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { MessageCircle, FileText, Mail } from "lucide-react";

import SectionHeader from "../components/shared/SectionHeader";
import Button from "../components/ui/Button";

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

        <div className="mt-12 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <Link to="/register">
            <Button size="lg">Create a free account</Button>
          </Link>

          <Link to="/login">
            <Button size="lg" variant="secondary">
              Sign in
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}
