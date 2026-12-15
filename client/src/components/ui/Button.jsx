import { motion } from "framer-motion";

import LoadingSpinner from "./LoadingSpinner";
import { buttonClasses } from "./buttonStyles";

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
  const classes = buttonClasses({ variant, size, fullWidth, className });

  const content = loading ? (
    <LoadingSpinner size={18} />
  ) : (
    <>
      {leftIcon && <span className="flex items-center">{leftIcon}</span>}
      <span>{children}</span>
      {rightIcon && <span className="flex items-center">{rightIcon}</span>}
    </>
  );

  const isInert = disabled || loading;

  if (plain) {
    return (
      <button
        type={type}
        onClick={onClick}
        disabled={isInert}
        aria-busy={loading || undefined}
        // Plain buttons have no Framer wrapper, so give them the same
        // instant press feedback via CSS (transform-only, cheap to animate).
        className={`${classes} transition-[color,background-color,border-color,transform] active:scale-[0.97]`}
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
      disabled={isInert}
      aria-busy={loading || undefined}
      // Feedback starts on press (pointer-down), and settles on a spring so
      // it feels continuous rather than a fixed-length tween.
      whileHover={!isInert ? { scale: 1.015 } : undefined}
      whileTap={!isInert ? { scale: 0.97 } : undefined}
      transition={{ type: "spring", bounce: 0, duration: 0.28 }}
      className={classes}
      {...props}
    >
      {content}
    </motion.button>
  );
}
