import { motion } from "framer-motion";
import { ArrowRight, Zap } from "lucide-react";
import { Link } from "react-router-dom";

export default function Contact() {
  return (
    <section id="contact" className="py-20 md:py-28 lg:py-32 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl"></div>
      </div>

      <div className="relative container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="rounded-2xl border border-gray-700/50 bg-gradient-to-r from-indigo-600/10 via-gray-900/80 to-purple-600/10 p-8 md:p-16 text-center"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 mb-8">
            <Zap size={16} className="text-indigo-400" />
            <span className="text-sm font-medium text-indigo-300">Start Your Journey</span>
          </div>

          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-6">
            Experience AI Without Friction
          </h2>

          <p className="text-lg text-gray-400 max-w-2xl mx-auto mb-8">
            Join thousands of professionals who are already using Ladora to work smarter, create faster, and collaborate better. No credit card required.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-8">
            <Link to="/register" className="btn btn-primary group">
              Get Started Free
              <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link to="/login" className="btn btn-secondary">
              Sign In
            </Link>
          </div>

          <p className="text-sm text-gray-500">
            ✓ Free forever plan · ✓ No credit card · ✓ 8 AI modules
          </p>
        </motion.div>
      </div>
    </section>
  );
}