import { motion } from "framer-motion";

const companies = [
  "Google",
  "Microsoft",
  "OpenAI",
  "GitHub",
  "MongoDB",
  "Vercel",
];

export default function TrustedBy() {
  return (
    <section className="relative py-20">
      <div className="mx-auto max-w-7xl px-6 lg:px-16 xl:px-20">

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-12 text-center text-sm font-medium uppercase tracking-[0.35em] text-slate-500"
        >
          Trusted Technologies
        </motion.p>

        <div className="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-6">
          {companies.map((company) => (
            <motion.div
              key={company}
              initial={{ opacity: 0, y: 25 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              whileHover={{
                y: -5,
                scale: 1.03,
              }}
              className="flex h-20 items-center justify-center rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl transition-all duration-300 hover:border-blue-500/30 hover:bg-white/10"
            >
              <span className="text-lg font-semibold text-slate-300">
                {company}
              </span>
            </motion.div>
          ))}
        </div>

      </div>
    </section>
  );
}