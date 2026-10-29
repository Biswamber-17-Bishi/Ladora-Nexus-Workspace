import { motion } from "framer-motion";
import { Bot, FileText, Languages, Mail, Mic, Calendar, Image, Database } from "lucide-react";

const modules = [
  { icon: Bot, name: "AI Chat", color: "text-blue-400", bg: "bg-blue-500/10" },
  { icon: FileText, name: "PDF AI", color: "text-purple-400", bg: "bg-purple-500/10" },
  { icon: Languages, name: "Translator", color: "text-cyan-400", bg: "bg-cyan-500/10" },
  { icon: Mail, name: "Email AI", color: "text-green-400", bg: "bg-green-500/10" },
  { icon: Mic, name: "Voice AI", color: "text-orange-400", bg: "bg-orange-500/10" },
  { icon: Calendar, name: "Calendar", color: "text-pink-400", bg: "bg-pink-500/10" },
  { icon: Image, name: "Image AI", color: "text-indigo-400", bg: "bg-indigo-500/10" },
  { icon: Database, name: "Data AI", color: "text-emerald-400", bg: "bg-emerald-500/10" },
];

export default function HeroPreview() {
  return (
    <motion.div
      initial={{ opacity: 0, x: 50 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.8, delay: 0.2 }}
      className="relative mx-auto w-full max-w-lg"
    >
      {/* Main Window */}
      <div className="rounded-2xl border border-gray-700/50 bg-gradient-to-br from-gray-900/80 to-gray-800/80 shadow-2xl overflow-hidden backdrop-blur-sm">
        {/* Title Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-700/30">
          <div className="flex gap-2">
            <div className="w-3 h-3 rounded-full bg-red-500/80"></div>
            <div className="w-3 h-3 rounded-full bg-yellow-500/80"></div>
            <div className="w-3 h-3 rounded-full bg-green-500/80"></div>
          </div>
          <span className="text-xs text-gray-400 font-medium">Ladora Workspace</span>
          <div className="w-8"></div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {/* Status */}
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-white font-semibold">Connected AI Modules</h3>
              <p className="text-xs text-gray-400 mt-1">Your unified workplace</p>
            </div>
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-green-500/10 border border-green-500/30">
              <div className="w-2 h-2 rounded-full bg-green-400"></div>
              <span className="text-xs text-green-300 font-medium">Live</span>
            </div>
          </div>

          {/* Modules Grid */}
          <div className="grid grid-cols-4 gap-2 mt-6">
            {modules.map((module, i) => {
              const Icon = module.icon;
              return (
                <motion.div
                  key={module.name}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.3 + i * 0.05 }}
                  whileHover={{ scale: 1.05, y: -2 }}
                  className="flex flex-col items-center gap-2 p-3 rounded-lg bg-gray-800/50 border border-gray-700/30 hover:border-gray-600/50 transition-all cursor-pointer"
                >
                  <div className={`p-2 rounded-lg ${module.bg}`}>
                    <Icon size={20} className={module.color} />
                  </div>
                  <span className="text-xs text-gray-400 text-center font-medium">{module.name}</span>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Floating Badge - Top Left */}
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.5 }}
        animate={{
          y: [0, -10, 0],
        }}
        transition={{ duration: 4, repeat: Infinity }}
        className="absolute -left-20 -top-8 hidden lg:block"
      >
        <div className="rounded-lg border border-indigo-500/30 bg-gray-900/90 backdrop-blur px-4 py-3 shadow-lg">
          <p className="text-xs text-gray-400">8 AI Tools</p>
          <p className="text-sm font-bold text-white mt-1">Integrated</p>
        </div>
      </motion.div>

      {/* Floating Badge - Bottom Right */}
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.6 }}
        animate={{
          y: [0, 10, 0],
        }}
        transition={{ duration: 5, repeat: Infinity, delay: 0.5 }}
        className="absolute -right-20 -bottom-8 hidden lg:block"
      >
        <div className="rounded-lg border border-purple-500/30 bg-gray-900/90 backdrop-blur px-4 py-3 shadow-lg">
          <p className="text-xs text-gray-400">Status</p>
          <p className="text-sm font-bold text-white mt-1">Production</p>
        </div>
      </motion.div>
    </motion.div>
  );
}