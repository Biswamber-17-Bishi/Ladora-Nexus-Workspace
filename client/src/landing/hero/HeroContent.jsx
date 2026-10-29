import { motion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";

import Button from "../../components/ui/Button";

const fadeUp = {
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
};

export default function HeroContent() {
  return (
    <motion.div
      variants={fadeUp}
      initial="initial"
      animate="animate"
      transition={{ duration: 0.5 }}
      className="max-w-2xl"
    >
      {/* Badge */}
      <motion.div
        variants={fadeUp}
        transition={{ delay: 0.05 }}
        className="mb-8 inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-4 py-2"
      >
        <Sparkles size={16} className="text-cyan-400" />
        <span className="text-sm font-medium text-cyan-300">
          Modern AI Workspace
        </span>
      </motion.div>

      {/* Heading */}
      <motion.h1
        variants={fadeUp}
        transition={{ delay: 0.1 }}
        className="text-5xl font-bold leading-tight tracking-[-0.03em] text-white md:text-6xl lg:text-[4rem]"
      >
        Everything You Need,
        <br />
        <span className="bg-gradient-to-r from-cyan-400 via-blue-400 to-violet-400 bg-clip-text text-transparent">
          One Intelligent Workspace
        </span>
      </motion.h1>

      {/* Description */}
      <motion.p
        variants={fadeUp}
        transition={{ delay: 0.2 }}
        className="mt-6 max-w-xl text-lg leading-8 text-slate-400"
      >
        Ladora Nexus brings AI chat, document intelligence,
        resume building, translation, voice assistance,
        image tools, and data analysis into one secure,
        modern workspace.
      </motion.p>

      {/* CTA */}
      <motion.div
        variants={fadeUp}
        transition={{ delay: 0.3 }}
        className="mt-10 flex flex-col gap-4 sm:flex-row"
      >
        <Link to="/register">
          <Button
            size="lg"
            rightIcon={<ArrowRight size={18} />}
          >
            Get Started
          </Button>
        </Link>

        <Button
          size="lg"
          variant="secondary"
        >
          Explore Workspace
        </Button>
      </motion.div>

      {/* Feature Tags */}
      <motion.div
        variants={fadeUp}
        transition={{ delay: 0.4 }}
        className="mt-10 flex flex-wrap gap-3"
      >
        {[
          "AI Chat",
          "PDF Intelligence",
          "Resume Builder",
          "Translator",
          "Voice Assistant",
          "Data Analyzer",
        ].map((item) => (
          <span
            key={item}
            className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-sm text-slate-300"
          >
            {item}
          </span>
        ))}
      </motion.div>
    </motion.div>
  );
}