import { motion } from "framer-motion";

export default function PageSection({
  id,
  eyebrow,
  title,
  description,
  children,
  align = "center",
  className = "",
}) {
  return (
    <section id={id} className={`relative py-24 sm:py-28 lg:py-32 ${className}`}>
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 xl:px-10">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className={`mx-auto max-w-3xl ${align === "left" ? "ml-0 text-left" : "text-center"}`}
        >
          {eyebrow && (
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-4 py-2 text-sm font-medium text-cyan-300">
              <span className="h-2.5 w-2.5 rounded-full bg-cyan-400" />
              {eyebrow}
            </div>
          )}

          {title && (
            <h2 className="mt-6 text-3xl font-semibold tracking-tight text-white sm:text-4xl lg:text-5xl">
              {title}
            </h2>
          )}

          {description && (
            <p className="mt-5 text-base leading-8 text-slate-400 sm:text-lg">
              {description}
            </p>
          )}
        </motion.div>

        {children}
      </div>
    </section>
  );
}
