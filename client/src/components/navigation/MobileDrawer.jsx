import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight } from "lucide-react";

import NavLogo from "./NavLogo";
import Button from "../ui/Button";

const navItems = [
  { label: "Product", href: "#product" },
  { label: "Modules", href: "#modules" },
  { label: "How it works", href: "#workflow" },
  { label: "About", href: "#about" },
];

export default function MobileDrawer({ open, onClose }) {
  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            aria-hidden="true"
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          />

          {/* Panel */}
          <motion.div
            id="mobile-nav"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="fixed inset-x-0 top-16 z-40 border-b border-line bg-bg/95 backdrop-blur-xl lg:hidden"
          >
            <nav aria-label="Mobile" className="px-4 py-4 sm:px-6">
              <ul className="space-y-1">
                {navItems.map((item) => (
                  <li key={item.label}>
                    <a
                      href={item.href}
                      onClick={onClose}
                      className="block rounded-lg px-3 py-2.5 text-base font-medium text-muted transition-colors hover:bg-surface-2 hover:text-ink"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>

              <div className="mt-4 flex flex-col gap-3 border-t border-line pt-4">
                <Link
                  to="/login"
                  onClick={onClose}
                  className="flex h-11 items-center justify-center rounded-lg border border-line text-sm font-semibold text-ink transition-colors hover:bg-surface-2"
                >
                  Sign in
                </Link>

                <Link to="/register" onClick={onClose}>
                  <Button fullWidth rightIcon={<ArrowRight size={16} />}>
                    Get started
                  </Button>
                </Link>
              </div>
            </nav>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
