import { Wrench, Loader2, Check, X } from "lucide-react";

/**
 * Visualisation of tool calls made while generating a reply
 * (JSON-envelope tool protocol, see server/services/tools.service.js).
 *
 * events: [{ name: "calculator", status: "executing" | "done", ok?: boolean }]
 * Persisted messages store only the final { name, ok } pairs.
 */
export default function ToolChips({ events }) {
  if (!events?.length) return null;

  return (
    <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
      {events.map((ev, i) => {
        const pending = ev.status === "executing";
        return (
          <span
            key={`${ev.name}-${i}`}
            title={
              pending
                ? `Running ${ev.name}…`
                : ev.ok
                  ? `${ev.name} finished successfully`
                  : `${ev.name} failed — see the reply for the honest explanation`
            }
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-medium ${
              pending
                ? "border-accent/40 bg-accent/10 text-accent"
                : ev.ok
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                  : "border-red-500/30 bg-red-500/10 text-red-400"
            }`}
          >
            {pending ? (
              <Loader2 size={10} className="animate-spin" />
            ) : ev.ok ? (
              <Check size={10} />
            ) : (
              <X size={10} />
            )}
            <Wrench size={9} />
            {ev.name.replace(/_/g, " ")}
          </span>
        );
      })}
    </div>
  );
}
