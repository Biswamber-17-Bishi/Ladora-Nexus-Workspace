import { motion } from "framer-motion";
import LoadingSpinner from "./LoadingSpinner";

export default function Button({
  children,
  type = "button",
  onClick,
  disabled = false,
  loading = false,
  className = "",
}) {
  return (
    <motion.button
      whileHover={!disabled && !loading ? { scale: 1.02 } : {}}
      whileTap={!disabled && !loading ? { scale: 0.98 } : {}}
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={`
        w-full
        rounded-2xl
        py-3
        px-5
        font-semibold
        text-white
        bg-gradient-to-r
        from-blue-600
        to-violet-600
        hover:from-blue-500
        hover:to-violet-500
        transition-all
        duration-300
        shadow-lg
        shadow-blue-500/20
        disabled:opacity-60
        disabled:cursor-not-allowed
        ${className}
      `}
    >
      {loading ? (
        <LoadingSpinner size={20} />
      ) : (
        children
      )}
    </motion.button>
  );
}