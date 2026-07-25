import { motion } from "framer-motion";

export default function Card({
  children,
  className = "",
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 25 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45 }}
      className={`
        glass
        rounded-3xl
        border
        border-white/10
        shadow-2xl
        p-8
        ${className}
      `}
    >
      {children}
    </motion.div>
  );
}