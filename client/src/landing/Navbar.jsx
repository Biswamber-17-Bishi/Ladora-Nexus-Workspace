import { useEffect, useState } from "react";
import { Link as ScrollLink } from "react-scroll";
import { Link } from "react-router-dom";
import { Menu, X, Sparkles, ArrowRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const navItems = [
  { name: "Home", to: "home" },
  { name: "Features", to: "features" },
  { name: "AI Agents", to: "agents" },
  { name: "About", to: "about" },
  { name: "Contact", to: "contact" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);

    window.addEventListener("scroll", onScroll);

    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-5 pt-5">
      <motion.div
        initial={{ y: -60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6 }}
        className={`mx-auto flex h-20 max-w-7xl items-center justify-between rounded-2xl border transition-all duration-300 ${
          scrolled
            ? "border-white/10 bg-slate-950/75 shadow-2xl backdrop-blur-2xl"
            : "border-white/5 bg-white/[0.03] backdrop-blur-xl"
        }`}
      >
        {/* Logo */}

        <Link
          to="/"
          className="flex items-center gap-4 pl-6"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 via-cyan-500 to-violet-600 shadow-lg shadow-blue-500/25">
            <Sparkles
              size={22}
              className="text-white"
            />
          </div>

          <div>
            <h2 className="text-xl font-bold tracking-tight text-white">
              Ladora Nexus
            </h2>

            <p className="text-xs tracking-wide text-slate-400">
              AI Workspace
            </p>
          </div>
        </Link>

        {/* Desktop Nav */}

        <nav className="hidden items-center gap-2 rounded-full border border-white/5 bg-white/[0.03] px-3 py-2 lg:flex">
          {navItems.map((item) => (
            <ScrollLink
              key={item.name}
              to={item.to}
              smooth
              duration={600}
              offset={-90}
              spy
              activeClass="!text-white bg-white/10"
              className="cursor-pointer rounded-full px-5 py-2 text-sm font-medium text-slate-300 transition-all duration-300 hover:bg-white/5 hover:text-white"
            >
              {item.name}
            </ScrollLink>
          ))}
        </nav>

        {/* Right */}

        <div className="hidden items-center gap-3 pr-6 lg:flex">
          <Link
            to="/login"
            className="rounded-full px-5 py-2 text-sm font-medium text-slate-300 transition hover:text-white"
          >
            Sign In
          </Link>

          <Link
            to="/register"
            className="group flex items-center gap-2 rounded-full bg-gradient-to-r from-blue-600 to-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition-all duration-300 hover:-translate-y-1 hover:shadow-blue-500/40"
          >
            Get Started

            <ArrowRight
              size={16}
              className="transition group-hover:translate-x-1"
            />
          </Link>
        </div>

        {/* Mobile */}

        <button
          onClick={() => setOpen(!open)}
          className="mr-6 text-white lg:hidden"
        >
          {open ? <X size={28} /> : <Menu size={28} />}
        </button>
      </motion.div>
            <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.98 }}
            transition={{ duration: 0.25 }}
            className="mx-auto mt-3 max-w-7xl overflow-hidden rounded-2xl border border-white/10 bg-slate-950/95 backdrop-blur-2xl lg:hidden"
          >
            <div className="flex flex-col p-6">

              {navItems.map((item) => (
                <ScrollLink
                  key={item.name}
                  to={item.to}
                  smooth
                  duration={600}
                  offset={-90}
                  onClick={() => setOpen(false)}
                  className="rounded-xl px-4 py-4 text-base font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
                >
                  {item.name}
                </ScrollLink>
              ))}

              <div className="mt-6 flex flex-col gap-3">

                <Link
                  to="/login"
                  onClick={() => setOpen(false)}
                  className="rounded-xl border border-white/10 px-5 py-3 text-center font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
                >
                  Sign In
                </Link>

                <Link
                  to="/register"
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 via-cyan-500 to-violet-600 px-5 py-3 font-semibold text-white transition hover:scale-[1.02]"
                >
                  Get Started
                  <ArrowRight size={18} />
                </Link>

              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}