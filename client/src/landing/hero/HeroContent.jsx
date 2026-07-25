import { motion } from "framer-motion";
import { ArrowRight, Play, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { heroStats } from "./heroData";

export default function HeroContent() {
  return (
    <motion.div
      initial={{ opacity: 0, x: -40 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.7 }}
      className="max-w-xl"
    >
      {/* Badge */}
      <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-500/10 px-5 py-2 text-sm font-medium text-blue-300 backdrop-blur-md">
        <Sparkles size={16} />
        AI Powered Workspace
      </div>

      {/* Heading */}
      <h1 className="mt-8 text-4xl font-extrabold leading-tight tracking-tight text-white md:text-5xl xl:text-6xl">
        Build Faster.
        <br />
        Work Smarter.
        <br />
        <span className="bg-gradient-to-r from-blue-400 via-cyan-400 to-violet-400 bg-clip-text text-transparent">
          Powered by AI.
        </span>
      </h1>

      {/* Description */}
      <p className="mt-8 max-w-lg text-lg leading-8 text-slate-400">
        One intelligent workspace to chat with AI, analyze PDFs,
        translate languages, generate emails, summarize documents,
        manage notes, and automate your daily workflow from one
        powerful dashboard.
      </p>

      {/* Buttons */}
      <div className="mt-10 flex flex-wrap items-center gap-4">
        <Link
          to="/register"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-7 py-4 font-semibold text-white shadow-lg shadow-blue-600/20 transition-all duration-300 hover:-translate-y-1 hover:shadow-blue-500/40"
        >
          Get Started
          <ArrowRight size={18} />
        </Link>

        <button className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/60 px-7 py-4 font-medium text-white backdrop-blur-md transition-all duration-300 hover:border-blue-500 hover:bg-slate-800">
          <Play size={18} />
          Live Demo
        </button>
      </div>

      {/* Stats */}
      <div className="mt-14 flex flex-wrap gap-10 md:gap-14">
        {heroStats.map((stat) => (
          <div key={stat.label}>
            <h2 className="text-4xl font-bold text-white">
              {stat.value}
            </h2>

            <p className="mt-2 text-sm uppercase tracking-wide text-slate-400">
              {stat.label}
            </p>
          </div>
        ))}
      </div>
    </motion.div>
  );
}