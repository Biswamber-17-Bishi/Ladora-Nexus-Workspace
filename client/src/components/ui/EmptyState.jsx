import clsx from "clsx";

export default function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className = "",
}) {
  return (
    <div
      className={clsx(
        "flex flex-col items-center justify-center rounded-card border border-dashed border-line bg-surface-1/60 p-10 text-center",
        className
      )}
    >
      {Icon && (
        <div className="mb-5 rounded-xl border border-line bg-surface-2 p-4">
          <Icon
            size={28}
            aria-hidden="true"
            className="text-cyan"
          />
        </div>
      )}

      <h3 className="text-lg font-semibold text-ink">
        {title}
      </h3>

      {description && (
        <p className="mt-2 max-w-md text-sm leading-6 text-muted">
          {description}
        </p>
      )}

      {action && (
        <div className="mt-6">
          {action}
        </div>
      )}
    </div>
  );
}