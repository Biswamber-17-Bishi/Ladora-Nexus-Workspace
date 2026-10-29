import { Link } from "react-router-dom";
import { Mail } from "lucide-react";
import Logo from "../components/ui/Logo";

export default function Footer() {
  return (
    <footer className="border-t border-white/10 bg-slate-950/80">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 xl:px-10">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <Logo compact showTagline />
            <p className="mt-5 leading-7 text-slate-400">A modern AI-powered workspace that combines chat, document intelligence, translation, email generation, voice support, image creation, and data analysis in one connected experience.</p>
          </div>

          <div>
            <h3 className="mb-5 text-base font-semibold text-white">Navigation</h3>
            <ul className="space-y-3 text-sm text-slate-400">
              <li><a href="#home" className="transition hover:text-white">Home</a></li>
              <li><a href="#features" className="transition hover:text-white">Features</a></li>
              <li><a href="#about" className="transition hover:text-white">About</a></li>
              <li><a href="#tech" className="transition hover:text-white">Tech Stack</a></li>
            </ul>
          </div>

          <div>
            <h3 className="mb-5 text-base font-semibold text-white">Platform</h3>
            <ul className="space-y-3 text-sm text-slate-400">
              <li>AI Chat</li>
              <li>PDF Intelligence</li>
              <li>Voice Assistant</li>
              <li>Image AI</li>
            </ul>
          </div>

          <div>
            <h3 className="mb-5 text-base font-semibold text-white">Get Started</h3>
            <p className="mb-6 text-sm leading-7 text-slate-400">Create your workspace and start using the connected tools in Ladora Nexus.</p>
            <div className="flex flex-col gap-3">
              <Link to="/register" className="rounded-2xl bg-gradient-to-r from-blue-600 via-cyan-500 to-violet-600 px-5 py-3 text-center text-sm font-semibold text-white transition hover:-translate-y-0.5">Create Account</Link>
              <Link to="/login" className="rounded-2xl border border-white/10 px-5 py-3 text-center text-sm font-semibold text-slate-200 transition hover:border-cyan-400/30 hover:bg-white/10">Sign In</Link>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-5 border-t border-white/10 pt-8 text-sm text-slate-500 md:flex-row">
          <p>© 2026 Ladora Nexus. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <a href="https://github.com" target="_blank" rel="noreferrer" className="transition hover:text-white">GitHub</a>
            <a href="https://linkedin.com" target="_blank" rel="noreferrer" className="transition hover:text-white">LinkedIn</a>
            <Mail size={18} className="cursor-pointer transition hover:text-white" />
          </div>
        </div>
      </div>
    </footer>
  );
}