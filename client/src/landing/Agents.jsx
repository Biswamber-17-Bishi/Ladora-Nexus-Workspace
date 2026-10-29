import { motion } from "framer-motion";
import { Bot, FileText, Languages, Mail, Mic, Calendar, Image, Code, CheckCircle } from "lucide-react";

const modules = [
  { icon: Bot, title: "AI Chat" },
  { icon: FileText, title: "PDF AI" },
  { icon: Languages, title: "Translator" },
  { icon: Mail, title: "Email AI" },
  { icon: Mic, title: "Voice AI" },
  { icon: Calendar, title: "Calendar" },
  { icon: Image, title: "Image AI" },
  { icon: Code, title: "Data AI" },
];

const benefits = [
  "One secure login for entire workspace",
  "Seamless module switching",
  "Consistent design and workflow",
  "Built for professionals",
];

export default function Agents() {
  return (
    <section id="agents" className="py-20 md:py-28 lg:py-32 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl"></div>
      </div>

      <div className="relative container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Left Content */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
              One Workspace. <span className="grad-text">Infinite Possibilities.</span>
            </h2>
            <p className="text-lg text-gray-400 mb-8">
              All your AI tools integrated into a single, unified platform. Work smarter, not harder.
            </p>

            <div className="space-y-4 mb-8">
              {benefits.map((benefit, i) => (
                <motion.div
                  key={benefit}
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  className="flex items-center gap-3"
                >
                  <CheckCircle size={20} className="text-indigo-400 flex-shrink-0" />
                  <span className="text-gray-300">{benefit}</span>
                </motion.div>
              ))}
            </div>

            <button className="btn btn-primary">Explore Workspace</button>
          </motion.div>

          {/* Right - Modules Display */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="card"
          >
            <div className="mb-6">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xl font-semibold text-white">Connected Modules</h3>
                <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-green-500/10 border border-green-500/30">
                  <div className="w-2 h-2 rounded-full bg-green-400"></div>
                  <span className="text-xs text-green-300 font-medium">Live</span>
                </div>
              </div>
              <p className="text-sm text-gray-500">Your unified AI workspace</p>
            </div>

            <div className="grid grid-cols-4 gap-3">
              {modules.map((module, i) => {
                const Icon = module.icon;
                return (
                  <motion.div
                    key={module.title}
                    initial={{ opacity: 0, scale: 0.8 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.05 }}
                    whileHover={{ scale: 1.05, y: -2 }}
                    className="flex flex-col items-center gap-2 p-3 rounded-lg bg-gray-800/30 border border-gray-700/30 hover:border-indigo-500/30 transition-all cursor-pointer"
                  >
                    <div className="p-2 rounded-lg bg-indigo-500/10">
                      <Icon size={20} className="text-indigo-400" />
                    </div>
                    <span className="text-xs text-gray-400 text-center font-medium">{module.title}</span>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}