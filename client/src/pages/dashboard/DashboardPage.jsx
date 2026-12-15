import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowUpRight, Sparkles, ShieldCheck, Zap } from "lucide-react";

import { useAuth } from "../../context/auth";
import ButtonLink from "../../components/ui/ButtonLink";
import { modules } from "../../data/modules";
import { getModuleTheme } from "../../data/moduleThemes";

export default function DashboardPage() {
  const { user } = useAuth();
  const name = user?.fullName || user?.name || "there";

  return (
    <div className="space-y-10 pb-4">
      {/* Welcome */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="relative isolate overflow-hidden rounded-3xl border border-line bg-surface-1 p-6 sm:p-8"
      >
        <div
          className="pointer-events-none absolute inset-0 -z-10"
          aria-hidden="true"
        >
          <div className="absolute -right-24 -top-28 h-80 w-80 rounded-full bg-sky-500/20 blur-[110px]" />
          <div className="absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-cyan-400/10 blur-[110px]" />
          <div className="absolute inset-0 bg-[linear-gradient(115deg,rgba(255,255,255,0.05),transparent_45%)]" />
        </div>

        <span className="inline-flex items-center gap-2 rounded-full border border-line bg-bg-deep/60 px-3 py-1 text-xs font-medium text-cyan">
          <Sparkles size={14} aria-hidden="true" />
          AI Workspace
        </span>

        <h1 className="mt-5 max-w-3xl text-3xl font-bold tracking-[-0.03em] text-ink sm:text-4xl">
          Welcome back, {name}
        </h1>

        <p className="mt-4 max-w-2xl text-base leading-7 text-muted">
          Everything you work on lives here — chat, documents, resumes,
          translations, images, email, voice, data analysis, and dataset
          cleaning, connected in one secure workspace. Laddlo, the built-in
          guide, is always one click away.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <ButtonLink
            to="/dashboard/chat"
            size="md"
            className="module-btn"
            rightIcon={<ArrowUpRight size={16} />}
          >
            Start chatting
          </ButtonLink>
          <ButtonLink to="/dashboard/pdf" size="md" variant="secondary">
            Upload a document
          </ButtonLink>
        </div>

        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          {[
            { icon: Zap, label: "9 modules", hint: "Connected in one place" },
            { icon: ShieldCheck, label: "Private session", hint: "Your data stays yours" },
            { icon: Sparkles, label: "AI assisted", hint: "From draft to done" },
          ].map(({ icon: Icon, label, hint }) => (
            <div
              key={label}
              className="flex items-center gap-3 rounded-xl border border-line bg-bg-deep/50 px-4 py-3"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-surface-2 text-cyan">
                <Icon size={17} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">{label}</p>
                <p className="truncate text-xs text-faint">{hint}</p>
              </div>
            </div>
          ))}
        </div>
      </motion.section>

      {/* Modules — driven by the single canonical catalog */}
      <section aria-labelledby="modules-heading">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
          <h2 id="modules-heading" className="text-xl font-semibold text-ink">
            Your modules
          </h2>
          <p className="text-sm text-faint">Pick a tool and keep moving.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {modules.map((module, index) => {
            const Icon = module.icon;
            const theme = getModuleTheme(module.key);

            return (
              <motion.div
                key={module.title}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: index * 0.04 }}
              >
                <Link
                  to={module.path}
                  className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface-1 p-5 transition-[border-color,background-color,transform] duration-200 hover:-translate-y-0.5 hover:border-[var(--card-ring)] hover:bg-surface-2 motion-reduce:hover:translate-y-0"
                  style={{
                    "--card-accent": theme.accent,
                    "--card-soft": theme.soft,
                    "--card-ring": theme.ring,
                  }}
                >
                  <span
                    className="pointer-events-none absolute inset-x-0 top-0 h-24 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                    style={{
                      background:
                        "linear-gradient(180deg, var(--card-soft), transparent)",
                    }}
                    aria-hidden="true"
                  />

                  <span
                    className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105"
                    style={{ background: theme.soft, color: theme.text }}
                  >
                    <Icon size={20} aria-hidden="true" />
                  </span>

                  <h3 className="text-base font-semibold text-ink">
                    {module.title}
                  </h3>

                  <p className="mt-2 flex-1 text-sm leading-6 text-muted">
                    {module.description}
                  </p>

                  <span
                    className="mt-4 inline-flex items-center gap-2 text-sm font-medium"
                    style={{ color: theme.text }}
                  >
                    Open module
                    <ArrowUpRight
                      size={15}
                      className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
