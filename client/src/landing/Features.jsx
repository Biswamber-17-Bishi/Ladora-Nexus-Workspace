import { motion } from "framer-motion";

import SectionHeader from "../components/shared/SectionHeader";
import { modules } from "../data/modules";
import { getModuleTheme } from "../data/moduleThemes";

/**
 * Module showcase — the nine supported product modules.
 */
export default function Features() {
  return (
    <section id="modules" className="relative py-20 sm:py-24 lg:py-28">
      <div className="ln-container">
        <SectionHeader
          eyebrow="Modules"
          title="Nine tools that share one workspace"
          description="Each module is focused on a single job, and all of them live behind one secure login."
        />

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {modules.map((module, i) => {
            const Icon = module.icon;
            const theme = getModuleTheme(module.key);

            return (
              <motion.article
                key={module.title}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ duration: 0.4, delay: (i % 4) * 0.05 }}
                className="group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-surface-1 p-5 transition-[border-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-[var(--card-ring)] hover:shadow-[0_18px_40px_-24px_var(--card-ring)] motion-reduce:hover:translate-y-0"
                style={{
                  "--card-accent": theme.accent,
                  "--card-soft": theme.soft,
                  "--card-ring": theme.ring,
                }}
              >
                <span className="ln-card-hairline" aria-hidden="true" />

                <span
                  className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105"
                  style={{ background: theme.soft, color: theme.text }}
                >
                  <Icon size={20} aria-hidden="true" />
                </span>

                <h3 className="text-base font-semibold text-ink">
                  {module.title}
                </h3>

                <p className="mt-2 text-sm leading-6 text-muted">
                  {module.description}
                </p>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
