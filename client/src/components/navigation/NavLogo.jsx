import { Link } from "react-router-dom";
import clsx from "clsx";
import LogoMark from "../brand/LogoMark";

const sizes = {
  sm: { mark: "h-8 w-8", title: "text-base", subtitle: "text-[11px]", gap: "gap-2" },
  md: { mark: "h-9 w-9", title: "text-[17px]", subtitle: "text-[11px]", gap: "gap-2.5" },
  lg: { mark: "h-11 w-11", title: "text-xl", subtitle: "text-xs", gap: "gap-3" },
};

export default function NavLogo({ size = "md", showText = true }) {
  const config = sizes[size] || sizes.md;

  return (
    <Link
      to="/"
      aria-label="Ladora Nexus — home"
      className={clsx(
        "group inline-flex items-center transition-opacity duration-200 hover:opacity-90",
        config.gap
      )}
    >
      <LogoMark decorative className={clsx("shrink-0 text-ink", config.mark)} />

      {showText && (
        <span className="leading-tight">
          <span
            className={clsx(
              "block font-semibold tracking-[-0.02em] text-ink",
              config.title
            )}
          >
            Ladora Nexus
          </span>
          <span
            className={clsx("block font-medium text-muted", config.subtitle)}
          >
            AI Workspace
          </span>
        </span>
      )}
    </Link>
  );
}
