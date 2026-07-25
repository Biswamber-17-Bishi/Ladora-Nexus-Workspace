import { motion } from "framer-motion";
import { ArrowRight, Mail, MessageSquare, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";

export default function Contact() {
  return (
    <section
      id="contact"
      className="relative py-32"
    >
      <div className="mx-auto max-w-7xl px-8 lg:px-20">

        <motion.div
          initial={{ opacity: 0, y: 35 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="overflow-hidden rounded-[36px] border border-white/10 bg-gradient-to-br from-blue-600/10 via-slate-900 to-violet-600/10 p-10 backdrop-blur-2xl lg:p-16"
        >
          <div className="grid items-center gap-12 lg:grid-cols-2">

            {/* Left */}

            <div>

              <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/20 bg-cyan-500/10 px-5 py-2 text-sm font-medium text-cyan-300">
                <Sparkles size={16} />
                Start Your Journey
              </div>

              <h2 className="mt-8 text-4xl font-bold leading-tight text-white md:text-5xl">
                Experience AI
                <br />
                Without Limits.
              </h2>

              <p className="mt-6 text-lg leading-8 text-slate-400">
                Join Ladora Nexus and access AI Chat, PDF Intelligence,
                Email Assistant, Translation, Voice AI, Image Generation,
                and much more from one intelligent workspace.
              </p>

              <div className="mt-10 flex flex-wrap gap-4">

                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-7 py-4 font-semibold text-white transition hover:-translate-y-1"
                >
                  Get Started Free

                  <ArrowRight size={18} />
                </Link>

                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-7 py-4 font-semibold text-white transition hover:border-blue-500/40"
                >
                  Sign In
                </Link>

              </div>

            </div>

            {/* Right */}

            <div className="grid gap-6">

              <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-8 backdrop-blur-xl">

                <Mail
                  className="mb-5 text-cyan-400"
                  size={34}
                />

                <h3 className="text-2xl font-semibold text-white">
                  Email Support
                </h3>

                <p className="mt-4 leading-8 text-slate-400">
                  Reach out for project inquiries, collaboration,
                  suggestions, or technical support.
                </p>

              </div>

              <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-8 backdrop-blur-xl">

                <MessageSquare
                  className="mb-5 text-violet-400"
                  size={34}
                />

                <h3 className="text-2xl font-semibold text-white">
                  AI Powered Platform
                </h3>

                <p className="mt-4 leading-8 text-slate-400">
                  Secure authentication, personal workspace,
                  AI history, responsive interface, and modern
                  full-stack architecture.
                </p>

              </div>

            </div>

          </div>
        </motion.div>

      </div>
    </section>
  );
}