import clsx from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Shared button tokens — kept in their own module (not a component file) so
 * both <Button> and <ButtonLink> stay pixel-identical and Fast Refresh is happy.
 */
export const variants = {
  primary: "bg-accent text-white shadow-card hover:bg-accent-strong",

  /** Module palette: resolves against the nearest <ModuleShell>. */
  module: "module-btn shadow-card",

  moduleSoft: "module-chip module-chip-hover",

  secondary: "border border-line bg-surface-2 text-ink hover:bg-line",

  ghost: "text-muted hover:bg-surface-2 hover:text-ink",

  outline:
    "border border-accent/60 bg-transparent text-ink hover:border-accent hover:bg-accent/10",

  danger: "bg-red-600 text-white shadow-card hover:bg-red-700",

  dangerGhost: "text-red-400 hover:bg-red-500/10 hover:text-red-300",
};

export const sizes = {
  sm: "h-9 px-3 text-sm",
  md: "h-11 px-5 text-sm",
  lg: "h-12 px-6 text-base",
  icon: "h-9 w-9 p-0",
  iconMd: "h-10 w-10 p-0",
  iconLg: "h-12 w-12 p-0",
};

const baseClasses =
  "inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors duration-200 " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--module)] focus-visible:ring-offset-2 focus-visible:ring-offset-bg " +
  "disabled:cursor-not-allowed disabled:opacity-55";

export function buttonClasses({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className = "",
} = {}) {
  return twMerge(
    clsx(
      baseClasses,
      variants[variant] || variants.primary,
      sizes[size] || sizes.md,
      fullWidth && "w-full",
      className
    )
  );
}
