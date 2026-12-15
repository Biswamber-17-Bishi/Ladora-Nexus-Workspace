/**
 * Per-module visual identity.
 *
 * The same keys drive `<ModuleShell module="…">` (CSS custom properties)
 * and lighter surfaces like dashboard/landing cards, so a module looks the
 * same everywhere it appears. Keep accents distinct enough that scanning
 * the workspace feels like separate tools rather than one tinted clone.
 */
export const moduleThemes = {
  chat: {
    accent: "#38bdf8",
    text: "#7dd3fc",
    soft: "rgb(56 189 248 / 0.13)",
    ring: "rgb(56 189 248 / 0.38)",
    gradient: "from-sky-400/25 via-cyan-400/10 to-transparent",
  },
  pdf: {
    accent: "#60a5fa",
    text: "#93c5fd",
    soft: "rgb(96 165 250 / 0.14)",
    ring: "rgb(96 165 250 / 0.38)",
    gradient: "from-blue-500/25 via-cyan-400/10 to-transparent",
  },
  resume: {
    accent: "#2dd4bf",
    text: "#5eead4",
    soft: "rgb(45 212 191 / 0.13)",
    ring: "rgb(45 212 191 / 0.36)",
    gradient: "from-teal-400/25 via-sky-400/10 to-transparent",
  },
  translator: {
    accent: "#818cf8",
    text: "#a5b4fc",
    soft: "rgb(129 140 248 / 0.14)",
    ring: "rgb(129 140 248 / 0.38)",
    gradient: "from-indigo-400/25 via-sky-400/10 to-transparent",
  },
  image: {
    accent: "#e879f9",
    text: "#f5d0fe",
    soft: "rgb(232 121 249 / 0.14)",
    ring: "rgb(232 121 249 / 0.36)",
    gradient: "from-fuchsia-400/25 via-violet-400/10 to-transparent",
  },
  email: {
    accent: "#fbbf24",
    text: "#fde68a",
    soft: "rgb(251 191 36 / 0.13)",
    ring: "rgb(251 191 36 / 0.36)",
    gradient: "from-amber-400/25 via-orange-400/10 to-transparent",
  },
  voice: {
    accent: "#34d399",
    text: "#6ee7b7",
    soft: "rgb(52 211 153 / 0.13)",
    ring: "rgb(52 211 153 / 0.36)",
    gradient: "from-emerald-400/25 via-cyan-400/10 to-transparent",
  },
  data: {
    accent: "#22d3ee",
    text: "#67e8f9",
    soft: "rgb(34 211 238 / 0.13)",
    ring: "rgb(34 211 238 / 0.36)",
    gradient: "from-cyan-400/25 via-violet-400/10 to-transparent",
  },
  laddlo: {
    accent: "#a3e635",
    text: "#bef264",
    soft: "rgb(163 230 53 / 0.13)",
    ring: "rgb(163 230 53 / 0.36)",
    gradient: "from-lime-400/25 via-cyan-400/10 to-transparent",
  },
  cleaning: {
    accent: "#a3e635",
    text: "#bef264",
    soft: "rgb(163 230 53 / 0.13)",
    ring: "rgb(163 230 53 / 0.36)",
    gradient: "from-lime-400/25 via-cyan-400/10 to-transparent",
  },
};

export const getModuleTheme = (key) => moduleThemes[key] || moduleThemes.chat;
