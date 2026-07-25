import { Link } from "react-router-dom";
import { Brain, Mail } from "lucide-react";

export default function Footer() {
  return (
    <footer className="border-t border-white/10 bg-slate-950">
      <div className="mx-auto max-w-7xl px-8 py-16 lg:px-20">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600">
                <Brain size={26} className="text-white" />
              </div>

              <div>
                <h2 className="text-xl font-bold text-white">
                  Ladora Nexus
                </h2>

                <p className="text-sm text-slate-400">
                  Gateway to Innovation
                </p>
              </div>
            </div>

            <p className="mt-6 leading-7 text-slate-400">
              A modern AI-powered productivity platform that combines
              chat, PDF intelligence, email generation, translation,
              voice assistance, image generation, and more in one
              intelligent workspace.
            </p>
          </div>

          {/* Navigation */}
          <div>
            <h3 className="mb-5 text-lg font-semibold text-white">
              Navigation
            </h3>

            <ul className="space-y-3 text-slate-400">
              <li>
                <a href="#home" className="hover:text-white">
                  Home
                </a>
              </li>

              <li>
                <a href="#features" className="hover:text-white">
                  Features
                </a>
              </li>

              <li>
                <a href="#about" className="hover:text-white">
                  About
                </a>
              </li>

              <li>
                <a href="#tech" className="hover:text-white">
                  Tech Stack
                </a>
              </li>
            </ul>
          </div>

          {/* Platform */}
          <div>
            <h3 className="mb-5 text-lg font-semibold text-white">
              Platform
            </h3>

            <ul className="space-y-3 text-slate-400">
              <li>AI Chat</li>
              <li>PDF Intelligence</li>
              <li>Email Generator</li>
              <li>Voice Assistant</li>
              <li>Image AI</li>
            </ul>
          </div>

          {/* CTA */}
          <div>
            <h3 className="mb-5 text-lg font-semibold text-white">
              Get Started
            </h3>

            <p className="mb-6 text-slate-400">
              Create your free account and start using AI today.
            </p>

            <div className="flex flex-col gap-3">
              <Link
                to="/register"
                className="rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-3 text-center font-semibold text-white transition hover:-translate-y-1"
              >
                Create Account
              </Link>

              <Link
                to="/login"
                className="rounded-xl border border-white/10 px-5 py-3 text-center font-semibold text-white transition hover:border-blue-500"
              >
                Sign In
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom */}
        <div className="mt-14 flex flex-col items-center justify-between gap-6 border-t border-white/10 pt-8 md:flex-row">
          <p className="text-sm text-slate-500">
            © 2026 Ladora Nexus. All rights reserved.
          </p>

          <div className="flex items-center gap-6 text-slate-400">
            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer"
              className="hover:text-white"
            >
              GitHub
            </a>

            <a
              href="https://linkedin.com"
              target="_blank"
              rel="noreferrer"
              className="hover:text-white"
            >
              LinkedIn
            </a>

            <Mail size={20} className="hover:text-white cursor-pointer" />
          </div>
        </div>
      </div>
    </footer>
  );
}