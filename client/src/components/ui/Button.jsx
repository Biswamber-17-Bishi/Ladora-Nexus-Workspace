import { motion } from "framer-motion";
import clsx from "clsx";
import { twMerge } from "tailwind-merge";
import LoadingSpinner from "./LoadingSpinner";

/**
 * Canonical button system — one source of truth for every clickable
 * action in the app (landing, auth, dashboard, modules).
 *
 * Variants: primary · secondary · ghost · outline · danger · dangerGhost
 * Sizes:    sm · md · lg · icon · iconMd · iconLg
 *
 * Pass `plain` to render a static <button> (no Framer hover motion) for
 * dense module UIs and row/card selectors.
 */
const variants = {
  primary:
    "bg-accent text-white shadow-card hover:bg-accent-strong",

  secondary:
    "border border-line bg-surface-2 text-ink hover:bg-line",

  ghost:
    "text-muted hover:bg-surface-2 hover:text-ink",

  outline:
    "border border-accent/60 bg-transparent text-ink hover:border-accent hover:bg-accent/10",

  danger:
    "bg-red-600 text-white shadow-card hover:bg-red-700",

  dangerGhost:
    "text-red-400 hover:bg-red-500/10 hover:text-red-300",
};

const sizes = {
  sm: "h-9 px-3 text-sm",
  md: "h-11 px-5 text-sm",
  lg: "h-12 px-6 text-base",
  icon: "h-9 w-9 p-0",
  iconMd: "h-10 w-10 p-0",
  iconLg: "h-12 w-12 p-0",
};

const baseClasses =
  "inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors duration-200 " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70 focus-visible:ring-offset-2 focus-visible:ring-offset-bg " +
  "disabled:cursor-not-allowed disabled:opacity-55";

export default function Button({
  children,
  type = "button",
  onClick,
  disabled = false,
  loading = false,
  variant = "primary",
  size = "md",
  fullWidth = false,
  leftIcon,
  rightIcon,
  plain = false,
  className = "",
  ...props
}) {
  const classes = twMerge(
    clsx(
      baseClasses,
      variants[variant] || variants.primary,
      sizes[size] || sizes.md,
      fullWidth && "w-full",
      className
    )
  );

  const content = loading ? (
    <LoadingSpinner size={18} />
  ) : (
    <>
      {leftIcon && <span className="flex items-center">{leftIcon}</span>}
      <span>{children}</span>
      {rightIcon && <span className="flex items-center">{rightIcon}</span>}
    </>
  );

  if (plain) {
    return (
      <button
        type={type}
        onClick={onClick}
        disabled={disabled || loading}
        className={classes}
        {...props}
      >
        {content}
      </button>
    );
  }

  return (
    <motion.button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      whileHover={!disabled && !loading ? { scale: 1.02, y: -1 } : {}}
      whileTap={!disabled && !loading ? { scale: 0.98 } : {}}
      transition={{ duration: 0.15 }}
      className={classes}
      {...props}
    >
      {content}
    </motion.button>
  );
}
