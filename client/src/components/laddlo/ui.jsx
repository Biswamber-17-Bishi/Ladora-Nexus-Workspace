import { AlertTriangle, CheckCircle2, Info, Sparkles } from "lucide-react";

import { fieldClass } from "../../styles/fieldClasses";
import { formatValue } from "./formatters";

const tones = {
  neutral: "border-line bg-surface-2 text-muted",
  good: "border-emerald-400/30 bg-emerald-400/10 text-emerald-200",
  warn: "border-amber-400/30 bg-amber-400/10 text-amber-200",
  danger: "border-rose-400/30 bg-rose-400/10 text-rose-200",
  info: "border-sky-400/30 bg-sky-400/10 text-sky-200",
  accent: "border-[var(--module-ring)] bg-[var(--module-soft)] text-[var(--module-text)]",
};

export function Badge({ children, tone = "neutral", className = "" }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium ${tones[tone] || tones.neutral} ${className}`}
    >
      {children}
    </span>
  );
}

export function StatCard({ label, value, hint, tone }) {
  return (
    <div className="rounded-2xl border border-line bg-surface-1 p-4">
      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-faint">
        {label}
      </p>
      <p className={`mt-1 text-2xl font-semibold ${tone ? tones[tone] : "text-ink"}`}>
        {value}
      </p>
      {hint && <p className="mt-1 text-xs leading-5 text-muted">{hint}</p>}
    </div>
  );
}

export function ScoreRing({ score = 0, size = 92 }) {
  const value = Math.max(0, Math.min(100, Number(score) || 0));
  const stroke = value >= 90 ? "#34d399" : value >= 70 ? "#22d3ee" : value >= 50 ? "#fbbf24" : "#fb7185";
  const radius = (size - 12) / 2;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="relative inline-flex" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#1d2637"
          strokeWidth="8"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={stroke}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference - (value / 100) * circumference}
        />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl font-bold text-ink">{value}</span>
        <span className="text-[9px] uppercase tracking-[0.16em] text-faint">quality</span>
      </span>
    </div>
  );
}

export function DataTable({ columns = [], rows = [], empty = "No rows.", minWidth = 560 }) {
  if (!rows.length) {
    return <p className="rounded-xl border border-line bg-surface-2 p-4 text-sm text-muted">{empty}</p>;
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-line">
      <table className="w-full text-left text-xs" style={{ minWidth }}>
        <thead className="bg-surface-2 text-[10px] uppercase tracking-[0.12em] text-faint">
          <tr>
            {columns.map((column) => (
              <th key={column} className="whitespace-nowrap px-3 py-2 font-semibold">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index} className="border-t border-line-soft hover:bg-surface-2/60">
              {columns.map((column) => (
                <td key={column} className="max-w-[260px] truncate px-3 py-2 text-muted" title={String(row?.[column] ?? "")}>
                  {formatValue(row?.[column])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SelectField({ label, value, onChange, options = [], className = "" }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-faint">
        {label}
      </span>
      <select className={fieldClass} value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => {
          const item = typeof option === "string" ? { value: option, label: option } : option;

          return (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          );
        })}
      </select>
    </label>
  );
}

export function FieldLabel({ children }) {
  return (
    <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-faint">
      {children}
    </span>
  );
}

/**
 * Multi-select for dataset columns. Uses a native multiple select so it stays
 * keyboard accessible, then reports a clean string array.
 */
export function MultiColumnPicker({
  label = "Columns",
  columns = [],
  value = [],
  onChange,
  className = "",
  hint,
}) {
  return (
    <label className={`block ${className}`}>
      <FieldLabel>{label}</FieldLabel>
      <select
        multiple
        className={`${fieldClass} h-auto min-h-[96px] py-2`}
        value={value}
        onChange={(event) =>
          onChange(
            Array.from(event.target.selectedOptions).map((option) => option.value)
          )
        }
      >
        {columns.map((column) => (
          <option key={column} value={column}>
            {column}
          </option>
        ))}
      </select>
      <span className="mt-1 block text-[11px] leading-4 text-faint">
        {hint || "Ctrl/Cmd-click to select more than one column."}
      </span>
    </label>
  );
}

const severityTone = { high: "danger", medium: "warn", low: "info", info: "neutral" };
const severityIcon = { high: AlertTriangle, medium: AlertTriangle, low: Info, info: Info };

export function InsightCard({ insight }) {
  const Icon = severityIcon[insight?.severity] || Info;

  return (
    <article className="rounded-2xl border border-line bg-surface-1 p-4">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 text-[var(--module-text)]">
          <Icon size={17} />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-ink">{insight.title}</h3>
            <Badge tone={severityTone[insight.severity] || "neutral"}>
              {insight.severity || "info"}
            </Badge>
          </div>
          <p className="mt-1 text-sm leading-6 text-muted">{insight.detail}</p>
        </div>
      </div>
    </article>
  );
}

export function EmptyHint({ icon: Icon = Sparkles, title, description, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-surface-1/60 p-8 text-center">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--module-soft)] text-[var(--module-text)]">
        <Icon size={22} />
      </span>
      <h3 className="mt-3 text-base font-semibold text-ink">{title}</h3>
      {description && <p className="mx-auto mt-1 max-w-lg text-sm leading-6 text-muted">{description}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

export function SuccessNote({ children }) {
  return (
    <div className="flex items-start gap-2 rounded-xl border border-emerald-400/25 bg-emerald-400/10 p-3 text-sm text-emerald-100">
      <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
      <span>{children}</span>
    </div>
  );
}

export function ErrorNote({ children }) {
  return (
    <div className="flex items-start gap-2 rounded-xl border border-rose-400/25 bg-rose-400/10 p-3 text-sm text-rose-100">
      <AlertTriangle size={16} className="mt-0.5 shrink-0" />
      <span>{children}</span>
    </div>
  );
}

