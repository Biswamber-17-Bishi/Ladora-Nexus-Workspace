import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";

import ButtonLink from "../../components/ui/ButtonLink";

const points = [
  "Chat, documents, resumes, and data in one place",
  "Secure account with your own private workspace",
  "Built for focused work, not tab-switching",
];

/**
 * Hero copy column.
 * Constrained to a readable measure so the headline never overflows.
 */
export default function HeroContent() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="lg:col-span-7"
    >
      <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface-1/80 px-3 py-1 text-xs font-medium text-muted backdrop-blur">
        <span
          className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-cyan to-violet-400"
          aria-hidden="true"
        />
        A connected AI workspace
      </span>

      <h1 className="mt-6 max-w-[18ch] text-4xl font-bold leading-[1.08] tracking-tight text-ink sm:text-5xl lg:text-[3.4rem]">
        Your tools, your documents, and{" "}
        <span className="ln-gradient-text">your AI</span> — in one place.
      </h1>

      <p className="mt-6 max-w-[52ch] text-base leading-7 text-muted sm:text-lg">
        Ladora Nexus brings AI chat, document intelligence, resume building,
        translation, images, email, voice, and data analysis together in a
        single, secure workspace.
      </p>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <ButtonLink to="/register" size="lg" rightIcon={<ArrowRight size={16} />}>
          Get started free
        </ButtonLink>

        <ButtonLink to="/login" size="lg" variant="secondary">
          Sign in
        </ButtonLink>
      </div>

      <ul className="mt-8 space-y-2.5">
        {points.map((point) => (
          <li key={point} className="flex items-start gap-2.5 text-sm text-muted">
            <span
              className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
              aria-hidden="true"
            />
            {point}
          </li>
        ))}
      </ul>
    </motion.div>
  );
}
