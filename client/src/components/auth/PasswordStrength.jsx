import { useMemo } from "react";
import { Check, X } from "lucide-react";

const passwordChecks = (password = "") => [
  { id: "length", label: "At least 8 characters", ok: password.length >= 8 },
  { id: "letter", label: "One letter", ok: /[a-zA-Z]/.test(password) },
  { id: "number", label: "One number", ok: /[0-9]/.test(password) },
  { id: "mixed", label: "Upper & lower case", ok: /[a-z]/.test(password) && /[A-Z]/.test(password) },
  { id: "symbol", label: "A symbol (recommended)", ok: /[^a-zA-Z0-9]/.test(password) },
];

/**
 * Password strength meter. The first three checks match the server policy;
 * the last two are recommendations that raise the score.
 */
export default function PasswordStrength({ password = "" }) {
  const checks = useMemo(() => passwordChecks(password), [password]);
  const score = checks.filter((check) => check.ok).length;
  const pct = Math.min(100, (score / checks.length) * 100);

  const tone =
    score <= 2 ? "bg-rose-400" : score === 3 ? "bg-amber-400" : score === 4 ? "bg-emerald-400" : "bg-cyan";

  if (!password) return null;

  return (
    <div className="rounded-xl border border-line bg-surface-1 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-faint">
          Password strength
        </span>
        <span className="text-[11px] font-medium text-muted">
          {score <= 2 ? "Weak" : score === 3 ? "Okay" : score === 4 ? "Strong" : "Excellent"}
        </span>
      </div>

      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
        <div
          className={`h-full rounded-full transition-all duration-300 ${tone}`}
          style={{ width: `${pct}%` }}
        />
      </div>

      <ul className="mt-2.5 grid gap-1 sm:grid-cols-2">
        {checks.map((check) => (
          <li
            key={check.id}
            className={`flex items-center gap-1.5 text-[11px] ${
              check.ok ? "text-emerald-300" : "text-faint"
            }`}
          >
            {check.ok ? <Check size={11} /> : <X size={11} />}
            {check.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
