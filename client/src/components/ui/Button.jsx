import { motion } from "framer-motion";
import clsx from "clsx";
import LoadingSpinner from "./LoadingSpinner";

const variants = {
  primary:
    "bg-gradient-to-r from-blue-600 via-cyan-500 to-violet-600 text-white shadow-lg shadow-blue-600/20 hover:shadow-blue-500/30",

  secondary:
    "border border-white/10 bg-white/5 text-slate-200 hover:border-cyan-400/30 hover:bg-white/10",

  ghost:
    "border border-transparent bg-transparent text-slate-300 hover:bg-white/5 hover:text-white",
};

const sizes = {
  sm: "h-9 px-3 text-sm",
  md: "h-11 px-5 text-sm",
  lg: "h-12 px-6 text-base",
};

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
  className = "",
}) {
  return (
    <motion.button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      whileHover={!disabled && !loading ? { scale: 1.02, y: -1 } : {}}
      whileTap={!disabled && !loading ? { scale: 0.98 } : {}}
      transition={{ duration: 0.15 }}
      className={clsx(
        "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-200",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950",
        "disabled:cursor-not-allowed disabled:opacity-60",
        variants[variant] || variants.primary,
        sizes[size] || sizes.md,
        fullWidth && "w-full",
        className
      )}
    >
      {loading ? (
        <LoadingSpinner size={18} />
      ) : (
        <>
          {leftIcon && (
            <span className="flex items-center">{leftIcon}</span>
          )}

          <span>{children}</span>

          {rightIcon && (
            <span className="flex items-center">{rightIcon}</span>
          )}
        </>
      )}
    </motion.button>
  );
}