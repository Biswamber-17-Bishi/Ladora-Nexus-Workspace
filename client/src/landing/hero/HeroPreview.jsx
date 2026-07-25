import { motion } from "framer-motion";
import { heroTools } from "./heroData";

export default function HeroPreview() {
  return (
    <motion.div
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.7 }}
      className="relative"
    >
      {/* Main Window */}
      <div className="overflow-hidden rounded-3xl border border-white/10 bg-slate-900/70 shadow-2xl backdrop-blur-2xl">

        {/* Window Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">

          <div className="flex gap-2">
            <span className="h-3 w-3 rounded-full bg-red-500" />
            <span className="h-3 w-3 rounded-full bg-yellow-500" />
            <span className="h-3 w-3 rounded-full bg-green-500" />
          </div>

          <span className="text-sm text-slate-400">
            Ladora Nexus Workspace
          </span>

        </div>

        {/* Tools */}
        <div className="grid grid-cols-2 gap-5 p-6">

          {heroTools.map((tool) => {
            const Icon = tool.icon;

            return (
              <motion.div
                key={tool.id}
                whileHover={{
                  y: -6,
                  scale: 1.03,
                }}
                className="rounded-2xl border border-white/5 bg-slate-800/70 p-5 transition-all duration-300"
              >
                <div
                  className={`mb-4 inline-flex rounded-xl p-3 ${tool.bg}`}
                >
                  <Icon
                    size={22}
                    className={tool.color}
                  />
                </div>

                <h3 className="font-semibold text-white">
                  {tool.title}
                </h3>

                <p className="mt-2 text-sm leading-6 text-slate-400">
                  {tool.description}
                </p>
              </motion.div>
            );
          })}

        </div>
      </div>

      {/* Floating Card 1 */}

      <motion.div
        animate={{
          y: [0, -10, 0],
        }}
        transition={{
          duration: 4,
          repeat: Infinity,
        }}
        className="absolute -left-8 top-20 hidden rounded-2xl border border-blue-500/20 bg-slate-900/90 px-5 py-4 backdrop-blur-xl lg:block"
      >
        <p className="text-sm text-slate-400">
          AI Requests
        </p>

        <h2 className="mt-1 text-3xl font-bold text-white">
          1.2M+
        </h2>
      </motion.div>

      {/* Floating Card 2 */}

      <motion.div
        animate={{
          y: [0, 10, 0],
        }}
        transition={{
          duration: 5,
          repeat: Infinity,
        }}
        className="absolute -right-8 bottom-16 hidden rounded-2xl border border-violet-500/20 bg-slate-900/90 px-5 py-4 backdrop-blur-xl lg:block"
      >
        <p className="text-sm text-slate-400">
          Productivity
        </p>

        <h2 className="mt-1 text-3xl font-bold text-white">
          +98%
        </h2>
      </motion.div>

    </motion.div>
  );
}