import { motion } from "framer-motion";
import { Zap, Shield, Globe, Brain } from "lucide-react";

const highlights = [
  { icon: Brain, title: "AI-First Design", description: "Every feature optimized for intelligent, efficient workflows." },
  { icon: Zap, title: "Instant Switching", description: "Move between tools without losing context or momentum." },
  { icon: Globe, title: "For Everyone", description: "Students, professionals, creators—all in one platform." },
  { icon: Shield, title: "Secure & Reliable", description: "Enterprise-grade security with thoughtful, intuitive design." },
];

export default function About() {
  return (
    <section id="about" className="py-20 md:py-28 lg:py-32 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-0 left-0 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl"></div>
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
            <span className="grad-text">Built for Modern Work</span>
          </h2>
          <p className="text-lg text-gray-400 max-w-2xl mx-auto">
            Ladora is engineered to bring together intelligence, security, and ease-of-use in one powerful platform.
          </p>
        </motion.div>

        {/* Highlights Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-16">
          {highlights.map((item, i) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="card"
              >
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 mt-1">
                    <div className="flex items-center justify-center h-12 w-12 rounded-lg bg-indigo-500/10 border border-indigo-500/20">
                      <Icon className="text-indigo-400" size={24} />
                    </div>
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-white mb-2">{item.title}</h3>
                    <p className="text-gray-400">{item.description}</p>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* CTA Section */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="rounded-xl border border-gray-700/50 bg-gradient-to-r from-indigo-600/10 to-purple-600/10 p-8 md:p-12 text-center"
        >
          <h3 className="text-2xl md:text-3xl font-bold text-white mb-4">
            Ready to transform your workflow?
          </h3>
          <p className="text-gray-400 mb-8 max-w-xl mx-auto">
            Join professionals who are already using Ladora to work smarter, faster, and more creatively.
          </p>
          <button className="btn btn-primary">Get Started Free</button>
        </motion.div>
      </div>
    </section>
  );
}