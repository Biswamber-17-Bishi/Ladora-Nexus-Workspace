import { motion } from "framer-motion";
import { Bot, FileText, Image, Languages, Mail, Mic, ArrowRight } from "lucide-react";

const features = [
  { icon: Bot, title: "AI Chat", description: "Intelligent conversations powered by Gemini AI for brainstorming and problem-solving." },
  { icon: FileText, title: "PDF Intelligence", description: "Upload documents and extract insights, summaries, and key information instantly." },
  { icon: Languages, title: "AI Translator", description: "Translate content across 50+ languages while preserving meaning and context." },
  { icon: Mail, title: "Email Generator", description: "Compose professional emails and replies in seconds with guided workflows." },
  { icon: Mic, title: "Voice Assistant", description: "Speak naturally with AI and convert conversations into actionable outputs." },
  { icon: Image, title: "Image AI", description: "Generate visual concepts, illustrations, and creative assets on demand." },
];

export default function Features() {
  return (
    <section id="features" className="py-20 md:py-28 lg:py-32 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl"></div>
      </div>

      <div className="relative container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16 md:mb-20"
        >
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-6">
            Everything you need. <span className="grad-text">In one place.</span>
          </h2>
          <p className="text-lg text-gray-400 max-w-2xl mx-auto">
            Eight powerful AI modules working together to transform how you work, create, and collaborate.
          </p>
        </motion.div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, i) => {
            const Icon = feature.icon;
            return (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="card group"
              >
                <div className="mb-4 inline-flex items-center justify-center w-12 h-12 rounded-lg bg-indigo-500/10 border border-indigo-500/20 group-hover:bg-indigo-500/20 transition-all">
                  <Icon className="text-indigo-400" size={24} />
                </div>
                <h3 className="text-xl font-semibold text-white mb-3">{feature.title}</h3>
                <p className="text-gray-400 mb-4">{feature.description}</p>
                <button className="inline-flex items-center gap-2 text-indigo-400 hover:text-indigo-300 transition-colors text-sm font-medium group-hover:gap-3">
                  Learn more <ArrowRight size={16} />
                </button>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}