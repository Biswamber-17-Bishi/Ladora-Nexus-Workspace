import { Link } from "react-router-dom";
import logo from "../../assets/branding/ladora-nexus-logo.png";
import clsx from "clsx";

const sizes = {
  sm: {
    wrapper: "h-9 w-9",
    title: "text-base",
    subtitle: "text-[11px]",
    gap: "gap-2",
  },
  md: {
    wrapper: "h-11 w-11",
    title: "text-[17px]",
    subtitle: "text-xs",
    gap: "gap-2.5",
  },
  lg: {
    wrapper: "h-14 w-14",
    title: "text-xl",
    subtitle: "text-sm",
    gap: "gap-3",
  },
};

export default function NavLogo({ size = "md", showText = true }) {
  const config = sizes[size] || sizes.md;

  return (
    <Link
      to="/"
      aria-label="Ladora Nexus Home"
      className={clsx(
        "group inline-flex items-center transition-opacity duration-200 hover:opacity-90",
        config.gap
      )}
    >
      {/* Logo */}
      <div
        className={clsx(
          "flex items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-slate-900 transition-all duration-200 group-hover:border-cyan-400/30",
          config.wrapper
        )}
      >
        <img
          src={logo}
          alt="Ladora Nexus Logo"
          className="h-full w-full object-contain"
          draggable={false}
        />
      </div>

      {/* Brand */}
      {showText && (
        <div className="leading-tight">
          <h1
            className={clsx(
              "font-semibold tracking-[-0.02em] text-white",
              config.title
            )}
          >
            Ladora Nexus
          </h1>

          <p
            className={clsx(
              "font-medium text-slate-400",
              config.subtitle
            )}
          >
            AI Workspace
          </p>
        </div>
      )}
    </Link>
  );
}