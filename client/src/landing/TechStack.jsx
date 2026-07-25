import { motion } from "framer-motion";
import {
  Atom,
  Palette,
  Database,
  Server,
  Cpu,
  ShieldCheck,
} from "lucide-react";

const technologies = [
  {
    icon: Atom,
    title: "React + Vite",
    category: "Frontend",
    color: "from-cyan-500 to-blue-500",
  },
  {
    icon: Palette,
    title: "Tailwind CSS",
    category: "UI Design",
    color: "from-sky-500 to-cyan-500",
  },
  {
    icon: Server,
    title: "Express.js",
    category: "Backend",
    color: "from-emerald-500 to-green-500",
  },
  {
    icon: Database,
    title: "MongoDB Atlas",
    category: "Database",
    color: "from-green-500 to-lime-500",
  },
  {
    icon: Cpu,
    title: "Gemini AI",
    category: "AI Engine",
    color: "from-violet-500 to-fuchsia-500",
  },
  {
    icon: ShieldCheck,
    title: "JWT Authentication",
    category: "Security",
    color: "from-orange-500 to-red-500",
  },
];

export default function TechStack() {
  return (
    <section
      id="tech"
      className="relative py-32"
    >
      <div className="mx-auto max-w-7xl px-8 lg:px-20">

        {/* Heading */}

        <motion.div
          initial={{ opacity: 0, y: 35 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mx-auto max-w-3xl text-center"
        >
          <span className="rounded-full border border-cyan-500/20 bg-cyan-500/10 px-5 py-2 text-sm font-medium text-cyan-300">
            Modern Tech Stack
          </span>

          <h2 className="mt-6 text-4xl font-bold text-white md:text-5xl">
            Built With Modern Technologies
          </h2>

          <p className="mt-6 text-lg leading-8 text-slate-400">
            Ladora Nexus combines a fast frontend, secure backend,
            scalable database, and powerful AI into one production-ready
            platform.
          </p>
        </motion.div>

        {/* Grid */}

        <div className="mt-20 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">

          {technologies.map((tech, index) => {
            const Icon = tech.icon;

            return (
              <motion.div
                key={tech.title}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{
                  delay: index * 0.08,
                }}
                whileHover={{
                  y: -8,
                }}
                className="rounded-3xl border border-white/10 bg-white/[0.03] p-8 backdrop-blur-xl transition-all duration-300 hover:border-cyan-500/30"
              >
                <div
                  className={`mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br ${tech.color}`}
                >
                  <Icon
                    size={30}
                    className="text-white"
                  />
                </div>

                <p className="text-sm uppercase tracking-wider text-cyan-300">
                  {tech.category}
                </p>

                <h3 className="mt-3 text-2xl font-semibold text-white">
                  {tech.title}
                </h3>
              </motion.div>
            );
          })}

        </div>

        {/* Bottom */}

        <motion.div
          initial={{ opacity: 0, y: 35 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mt-24 rounded-[32px] border border-white/10 bg-gradient-to-r from-cyan-500/10 via-slate-900 to-violet-500/10 p-10 backdrop-blur-xl"
        >
          <div className="flex flex-col items-center justify-between gap-8 lg:flex-row">

            <div>
              <h3 className="text-3xl font-bold text-white">
                Designed For Performance & Scale
              </h3>

              <p className="mt-4 max-w-2xl text-lg leading-8 text-slate-400">
                Clean architecture, reusable components, secure APIs,
                responsive UI, and AI integration make Ladora Nexus a
                complete full-stack application.
              </p>
            </div>

            <div className="text-center lg:text-right">
              <h2 className="text-5xl font-bold text-white">
                100%
              </h2>

              <p className="mt-2 text-slate-400">
                Modern Full Stack
              </p>
            </div>

          </div>
        </motion.div>

      </div>
    </section>
  );
}