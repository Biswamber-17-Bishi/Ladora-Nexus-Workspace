import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ShieldCheck, Layout, Zap, Lock } from "lucide-react";

import SectionHeader from "../components/shared/SectionHeader";
import Button from "../components/ui/Button";

const benefits = [
  {
    icon: Layout,
    title: "One consistent workspace",
    description:
      "Every module shares the same interface, so you learn it once and move faster everywhere.",
  },
  {
    icon: Lock,
    title: "Private by default",
    description:
      "Your account is protected by secure JWT authentication, and your work stays yours.",
  },
  {
    icon: Zap,
    title: "Less tab-switching",
    description:
      "Chat, documents, and data analysis sit side by side instead of in scattered apps.",
  },
  {
    icon: ShieldCheck,
    title: "Built for real work",
    description:
      "Focused tools for students, professionals, and creators — without unnecessary clutter.",
  },
];

/**
 * Product benefits.
 */
export default function TechStack() {
  return (
    <section id="benefits" className="relative py-20 sm:py-24 lg:py-28">
      <div className="ln-container">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left: copy + CTA */}
          <div className="lg:col-span-5">
            <SectionHeader
              align="left"
              eyebrow="Why Ladora Nexus"
              title="Built to keep you in flow"
              description="A calm, focused workspace instead of a pile of disconnected tools."
            />

            <div className="mt-8">
              <Link to="/register">
                <Button size="lg" rightIcon={<span aria-hidden="true">→</span>}>
                  Create your workspace
                </Button>
              </Link>
            </div>
          </div>

          {/* Right: benefit list */}
          <div className="lg:col-span-7">
            <div className="grid gap-5 sm:grid-cols-2">
              {benefits.map((benefit, i) => {
                const Icon = benefit.icon;

                return (
                  <motion.div
                    key={benefit.title}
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
                      {benefit.title}
                    </h3>

                    <p className="mt-2 text-sm leading-6 text-muted">
                      {benefit.description}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
