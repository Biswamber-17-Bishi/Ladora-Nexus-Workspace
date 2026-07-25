import { motion } from "framer-motion";
import {
  Bot,
  FileText,
  Image,
  Languages,
  Mail,
  Mic,
  ArrowRight,
} from "lucide-react";

const features = [
  {
    icon: Bot,
    title: "AI Chat Assistant",
    description:
      "Have intelligent conversations, generate ideas, solve problems, and boost productivity with Gemini AI.",
    gradient: "from-blue-500 to-cyan-500",
  },
  {
    icon: FileText,
    title: "PDF Intelligence",
    description:
      "Upload documents, summarize reports, extract key insights, and ask questions about any PDF instantly.",
    gradient: "from-violet-500 to-fuchsia-500",
  },
  {
    icon: Languages,
    title: "AI Translator",
    description:
      "Translate text into 50+ languages while preserving meaning, tone, and context.",
    gradient: "from-cyan-500 to-sky-500",
  },
  {
    icon: Mail,
    title: "Email Generator",
    description:
      "Generate professional emails, replies, and business communication within seconds.",
    gradient: "from-green-500 to-emerald-500",
  },
  {
    icon: Mic,
    title: "Voice Assistant",
    description:
      "Talk naturally with AI using voice input and receive instant intelligent responses.",
    gradient: "from-orange-500 to-red-500",
  },
  {
    icon: Image,
    title: "AI Image Studio",
    description:
      "Generate creative images, artwork, concepts, and social media visuals using AI.",
    gradient: "from-pink-500 to-violet-500",
  },
];

export default function Features() {
  return (
    <section
      id="features"
      className="relative py-32"
    >
      <div className="mx-auto max-w-7xl px-8 lg:px-20">

        {/* Heading */}

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mx-auto mb-20 max-w-3xl text-center"
        >
          <span className="rounded-full border border-cyan-500/20 bg-cyan-500/10 px-5 py-2 text-sm font-medium text-cyan-300">
            AI Modules
          </span>

          <h2 className="mt-6 text-4xl font-bold text-white md:text-5xl">
            Everything You Need
            <br />
            In One AI Workspace
          </h2>

          <p className="mt-6 text-lg leading-8 text-slate-400">
            Ladora Nexus combines powerful AI tools into a single
            intelligent workspace for students, developers,
            professionals, and businesses.
          </p>
        </motion.div>

        {/* Cards */}

        <div className="grid gap-8 md:grid-cols-2 xl:grid-cols-3">
          {features.map((feature, index) => {
            const Icon = feature.icon;

            return (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 35 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{
                  delay: index * 0.08,
                }}
                whileHover={{
                  y: -8,
                }}
                className="group rounded-3xl border border-white/10 bg-white/[0.03] p-8 backdrop-blur-xl transition-all duration-300 hover:border-blue-500/30"
              >
                <div
                  className={`mb-8 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br ${feature.gradient}`}
                >
                  <Icon
                    size={30}
                    className="text-white"
                  />
                </div>

                <h3 className="text-2xl font-semibold text-white">
                  {feature.title}
                </h3>

                <p className="mt-5 leading-8 text-slate-400">
                  {feature.description}
                </p>

                <button className="mt-8 flex items-center gap-2 text-blue-400 transition group-hover:gap-3">
                  Learn More

                  <ArrowRight size={18} />
                </button>
              </motion.div>
            );
          })}
        </div>

      </div>
    </section>
  );
}