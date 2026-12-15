import clsx from "clsx";

/**
 * Standard module panel: a translucent surface with an optional
 * icon/title/description header and an actions slot.
 *
 * Sections (not <h1>) — page titles belong to <PageHeader>.
 */
export default function Panel({
  icon: Icon,
  eyebrow,
  title,
  description,
  actions,
  children,
  className = "",
  bodyClassName = "",
  padded = true,
}) {
  return (
    <section
      className={clsx(
        "module-surface relative overflow-hidden",
        padded && "p-5 sm:p-6",
        className
      )}
    >
      {(title || actions || eyebrow) && (
        <div
          className={clsx(
            "flex flex-wrap items-start justify-between gap-3",
            (children || description) && "mb-5"
          )}
        >
          <div className="flex min-w-0 items-start gap-3">
            {Icon && (
              <span className="module-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
                <Icon size={19} aria-hidden="true" />
              </span>
            )}

            <div className="min-w-0">
              {eyebrow && (
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-faint">
                  {eyebrow}
                </p>
              )}
              {title && (
                <h2 className="truncate text-base font-semibold text-ink sm:text-lg">
                  {title}
                </h2>
              )}
              {description && (
                <p className="mt-1 text-sm leading-6 text-muted">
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
      )}

      <div className={bodyClassName}>{children}</div>
    </section>
  );
}
