import { NavLink } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import Button from "../ui/Button";

const navItems = [
  {
    label: "Features",
    path: "#features",
  },
  {
    label: "Workspace",
    path: "#workspace",
  },
  {
    label: "About",
    path: "#about",
  },
  {
    label: "Contact",
    path: "#contact",
  },
];

export default function DesktopMenu() {
  return (
    <>
      {/* Navigation */}
      <nav className="hidden items-center gap-8 lg:flex">
        {navItems.map((item) => (
          <a
            key={item.label}
            href={item.path}
            className="group relative text-sm font-medium text-slate-400 transition-colors duration-200 hover:text-white"
          >
            {item.label}

            <span className="absolute -bottom-2 left-0 h-0.5 w-0 rounded-full bg-cyan-400 transition-all duration-200 group-hover:w-full" />
          </a>
        ))}
      </nav>

      {/* Right Side */}
      <div className="hidden items-center gap-3 lg:flex">
        <NavLink
          to="/login"
          className="text-sm font-medium text-slate-300 transition-colors duration-200 hover:text-white"
        >
          Sign In
        </NavLink>

        <NavLink to="/register">
          <Button
            size="sm"
            rightIcon={<ArrowRight size={16} />}
          >
            Get Started
          </Button>
        </NavLink>
      </div>
    </>
  );
}