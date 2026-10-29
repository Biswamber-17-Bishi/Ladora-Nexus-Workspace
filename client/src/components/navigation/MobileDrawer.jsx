import { NavLink } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight } from "lucide-react";

import NavLogo from "./NavLogo";
import Button from "../ui/Button";

const navItems = [
  {
    label: "Features",
    href: "#features",
  },
  {
    label: "Workspace",
    href: "#workspace",
  },
  {
    label: "About",
    href: "#about",
  },
  {
    label: "Contact",
    href: "#contact",
  },
];

export default function MobileDrawer({
  open,
  onClose,
}) {
  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
          />

          {/* Drawer */}
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{
              type: "spring",
              stiffness: 320,
              damping: 32,
            }}
            className="fixed right-0 top-0 z-50 flex h-screen w-[320px] max-w-[85vw] flex-col border-l border-white/10 bg-slate-950 shadow-2xl lg:hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/10 p-5">
              <NavLogo />
            </div>

            {/* Navigation */}
            <nav className="flex flex-1 flex-col px-5 py-6">
              {navItems.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={onClose}
                  className="rounded-xl px-4 py-3 text-slate-300 transition-colors duration-200 hover:bg-white/5 hover:text-white"
                >
                  {item.label}
                </a>
              ))}

              <div className="mt-auto space-y-3 pt-8">
                <NavLink
                  to="/login"
                  onClick={onClose}
                >
                  <Button
                    variant="secondary"
                    fullWidth
                  >
                    Sign In
                  </Button>
                </NavLink>

                <NavLink
                  to="/register"
                  onClick={onClose}
                >
                  <Button
                    fullWidth
                    rightIcon={<ArrowRight size={18} />}
                  >
                    Get Started
                  </Button>
                </NavLink>
              </div>
            </nav>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}