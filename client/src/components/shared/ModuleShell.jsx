/**
 * Module page shell.
 *
 * Sets the module's palette (`data-module`) and paints a quiet, bounded
 * ambient layer behind the page content: two drifting colour orbs and a
 * masked grid. Purely decorative — never intercepts pointer events and
 * the global reduced-motion rule stops the drift animation.
 */
export default function ModuleShell({
  module = "chat",
  children,
  className = "",
  decorate = true,
}) {
  return (
    <div
      data-module={module}
      className={`module-shell relative isolate ${className}`}
    >
      {decorate && (
        <div className="module-decor" aria-hidden="true">
          <span className="module-orb module-orb-a" />
          <span className="module-orb module-orb-b" />
          <span className="module-grid" />
        </div>
      )}

      {children}
    </div>
  );
}
