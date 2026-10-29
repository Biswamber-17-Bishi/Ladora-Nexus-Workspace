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
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-slate-900/40 p-10 text-center",
        className
      )}
    >
      {Icon && (
        <div className="mb-5 rounded-xl border border-white/10 bg-slate-800 p-4">
          <Icon
            size={28}
            className="text-cyan-400"
          />
        </div>
      )}

      <h3 className="text-lg font-semibold text-white">
        {title}
      </h3>

      {description && (
        <p className="mt-2 max-w-md text-sm leading-6 text-slate-400">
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