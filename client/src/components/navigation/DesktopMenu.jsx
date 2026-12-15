import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

import ButtonLink from "../ui/ButtonLink";

const navItems = [
  { label: "Product", href: "#product" },
  { label: "Modules", href: "#modules" },
  { label: "How it works", href: "#workflow" },
  { label: "About", href: "#about" },
];

export default function DesktopMenu() {
  return (
    <div className="hidden items-center gap-8 lg:flex">
      {/* Section links */}
      <nav aria-label="Primary" className="flex items-center gap-7">
        {navItems.map((item) => (
          <a
            key={item.label}
            href={item.href}
            className="text-sm font-medium text-muted transition-colors duration-200 hover:text-ink"
          >
            {item.label}
          </a>
        ))}
      </nav>

      {/* Actions */}
      <div className="flex items-center gap-3">
        <Link
          to="/login"
          className="text-sm font-medium text-muted transition-colors duration-200 hover:text-ink"
        >
          Sign in
        </Link>

        <ButtonLink
          to="/register"
          size="sm"
          rightIcon={<ArrowRight size={15} />}
        >
          Get started
        </ButtonLink>
      </div>
    </div>
  );
}
