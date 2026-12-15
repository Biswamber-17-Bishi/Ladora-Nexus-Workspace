import { Link } from "react-router-dom";

import Container from "../components/ui/Container";
import Logo from "../components/ui/Logo";
import { modules } from "../data/modules";

const footerNav = [
  { label: "Product", href: "#product" },
  { label: "Modules", href: "#modules" },
  { label: "How it works", href: "#workflow" },
  { label: "About", href: "#about" },
  { label: "Get started", href: "#contact" },
];

export default function Footer() {
  return (
    <footer className="relative border-t border-line bg-bg-deep/60">
      <div
        className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/40 to-transparent"
        aria-hidden="true"
      />

      <Container className="py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="lg:col-span-1">
            <Logo size="sm" showTagline />
            <p className="mt-4 max-w-xs text-sm leading-6 text-muted">
              A connected AI workspace for chat, documents, resumes,
              translation, images, email, voice, and data.
            </p>
          </div>

          {/* Navigation */}
          <nav aria-label="Footer">
            <h3 className="text-sm font-semibold text-ink">Explore</h3>
            <ul className="mt-4 space-y-2.5">
              {footerNav.map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    className="text-sm text-muted transition-colors hover:text-ink"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {/* Modules */}
          <div>
            <h3 className="text-sm font-semibold text-ink">Modules</h3>
            <ul className="mt-4 space-y-2.5">
              {modules.map((module) => (
                <li key={module.title}>
                  <Link
                    to={module.path}
                    className="text-sm text-muted transition-colors hover:text-ink"
                  >
                    {module.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Account */}
          <div>
            <h3 className="text-sm font-semibold text-ink">Account</h3>
            <ul className="mt-4 space-y-2.5">
              <li>
                <Link
                  to="/login"
                  className="text-sm text-muted transition-colors hover:text-ink"
                >
                  Sign in
                </Link>
              </li>
              <li>
                <Link
                  to="/register"
                  className="text-sm text-muted transition-colors hover:text-ink"
                >
                  Create account
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-line pt-6">
          <p className="text-sm text-faint">
            © {new Date().getFullYear()} Ladora Nexus. All rights reserved.
          </p>
        </div>
      </Container>
    </footer>
  );
}
