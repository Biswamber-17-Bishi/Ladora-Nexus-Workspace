import { Link } from "react-router-dom";
import clsx from "clsx";
import LogoMark from "../brand/LogoMark";

const sizeMap = {
  xs: { mark: "h-8 w-8", title: "text-base", tagline: "text-[11px]" },
  sm: { mark: "h-9 w-9", title: "text-lg", tagline: "text-[11px]" },
  md: { mark: "h-10 w-10", title: "text-xl", tagline: "text-xs" },
  lg: { mark: "h-12 w-12", title: "text-2xl", tagline: "text-sm" },
  xl: { mark: "h-14 w-14", title: "text-3xl", tagline: "text-sm" },
};

/**
 * Brand lockup: L+N monogram + "Ladora Nexus" wordmark.
 * Mark uses currentColor so it adapts to light/dark contexts.
 */
export default function Logo({
  size = "md",
  center = false,
  compact = false,
  clickable = true,
  showTagline = false,
  tagline = "AI Workspace",
  className = "",
}) {
  const current = sizeMap[size] || sizeMap.md;

  const content = (
    <>
      <LogoMark decorative className={clsx("shrink-0 text-ink", current.mark)} />

      {!compact && (
        <div className="min-w-0">
          <span
            className={clsx(
              "block font-semibold tracking-[-0.02em] text-ink",
              current.title
            )}
          >
            Ladora Nexus
          </span>

          {showTagline && (
            <span
              className={clsx("mt-0.5 block text-muted", current.tagline)}
            >
              {tagline}
            </span>
          )}
        </div>
      )}
    </>
  );

  if (clickable) {
    return (
      <Link
        to="/"
        aria-label="Ladora Nexus — home"
        className={clsx(
          "inline-flex items-center gap-3 transition-opacity duration-200 hover:opacity-90",
          center && "justify-center",
          className
        )}
      >
        {content}
      </Link>
    );
  }

  return (
    <div
      className={clsx(
        "inline-flex items-center gap-3",
        center && "justify-center",
        className
      )}
    >
      {content}
    </div>
  );
}
