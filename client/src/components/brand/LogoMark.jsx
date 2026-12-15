/**
 * Ladora Nexus brand mark — Concept A
 * Minimal geometric L + N ligature.
 *
 * - Flat geometry, no gradients inside the mark
 * - Stems use currentColor (adapts to light/dark context)
 * - The diagonal "connection" stroke uses the accent blue
 * - Legible down to 16px, suitable for SVG / favicon / apps
 */
export default function LogoMark({
  className = "",
  accent = "#3B82F6",
  title = "Ladora Nexus",
  decorative = false,
}) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : title}
      aria-hidden={decorative || undefined}
      focusable="false"
    >
      {/* L: base + shared left stem (also the N's left stem) */}
      <path
        d="M14 26.5 H6.5 V6.5"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* N: right stem */}
      <path
        d="M25.5 26.5 V6.5"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* N: connection stroke (top of shared stem → base of right stem) */}
      <path
        d="M6.5 6.5 L25.5 26.5"
        stroke={accent}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
