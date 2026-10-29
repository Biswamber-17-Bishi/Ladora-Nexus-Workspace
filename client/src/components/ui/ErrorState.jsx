import { AlertTriangle } from "lucide-react";
import clsx from "clsx";

export default function ErrorState({
  title = "Something went wrong",
  description,
  action,
  className = "",
}) {
  return (
    <div
      className={clsx(
        "flex flex-col items-center justify-center rounded-2xl border border-red-500/20 bg-red-500/5 p-10 text-center",
        className
      )}
    >
      <div className="mb-5 rounded-xl bg-red-500/10 p-4">
        <AlertTriangle
          size={28}
          className="text-red-400"
        />
      </div>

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