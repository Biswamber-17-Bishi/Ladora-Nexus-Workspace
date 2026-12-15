/**
 * Dashboard page header — one pattern for every module page.
 *
 * Uses hierarchy from size + weight rather than a heavy card container, so
 * the page title never competes with the persistent topbar. An optional
 * `actions` slot holds page-level buttons (Save, Download, Clear…).
 *
 * The icon tile and eyebrow inherit the page's module palette through the
 * shared `--module-*` custom properties set by <ModuleShell>.
 */
export default function PageHeader({
  icon: Icon,
  eyebrow,
  title,
  description,
  actions,
  className = "",
}) {
  return (
    <div
      className={[
        "flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between",
        className,
      ].join(" ")}
    >
      <div className="flex items-start gap-4">
        {Icon && (
          <span className="module-icon flex h-12 w-12 shrink-0 items-center justify-center rounded-xl">
            <Icon size={24} aria-hidden="true" />
          </span>
        )}

        <div className="min-w-0">
          {eyebrow && (
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-faint">
              {eyebrow}
            </p>
          )}

          <h1 className="text-2xl font-bold tracking-[-0.02em] text-ink sm:text-3xl">
            {title}
          </h1>

          {description && (
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
              {description}
            </p>
          )}
        </div>
      </div>

      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {actions}
        </div>
      )}
    </div>
  );
}
