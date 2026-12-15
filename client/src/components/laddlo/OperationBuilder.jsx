import { useState } from "react";
import { Plus, Wand2 } from "lucide-react";

import Button from "../ui/Button";
import { fieldClass } from "../../styles/fieldClasses";
import { ErrorNote, FieldLabel, MultiColumnPicker, SelectField } from "./ui";

const TOOLS = [
  {
    op: "trim_text",
    label: "Trim whitespace",
    fields: [{ key: "columns", type: "columns", required: true }],
  },
  {
    op: "normalize_headers",
    label: "Normalise column headers",
    fields: [],
    description: "Lowercase, strip punctuation and remove duplicate header names.",
  },
  {
    op: "drop_duplicates",
    label: "Remove duplicate rows",
    fields: [
      { key: "columns", type: "columns" },
      { key: "keep", type: "select", options: ["first", "last"], default: "first" },
    ],
  },
  {
    op: "drop_missing",
    label: "Remove rows with missing values",
    fields: [
      { key: "columns", type: "columns" },
      { key: "how", type: "select", options: ["any", "all"], default: "any" },
    ],
  },
  {
    op: "fill_missing",
    label: "Fill missing values",
    fields: [
      { key: "columns", type: "columns" },
      {
        key: "method",
        type: "select",
        options: ["median", "mean", "mode", "constant", "zero", "ffill", "bfill"],
        default: "median",
      },
      { key: "value", type: "text", show: (values) => values.method === "constant" },
    ],
  },
  {
    op: "fill_missing_by_group",
    label: "Fill missing values by group",
    fields: [
      { key: "column", type: "column", required: true },
      { key: "group", type: "column", required: true },
      { key: "method", type: "select", options: ["median", "mean", "mode"], default: "median" },
    ],
  },
  {
    op: "replace_values",
    label: "Find and replace values",
    fields: [
      { key: "column", type: "column", required: true },
      { key: "mapping", type: "mapping", required: true, placeholder: "North=Northern, S=South" },
    ],
  },
  {
    op: "drop_columns",
    label: "Drop columns",
    fields: [{ key: "columns", type: "columns", required: true }],
  },
  {
    op: "keep_columns",
    label: "Keep only these columns",
    fields: [{ key: "columns", type: "columns", required: true }],
  },
  {
    op: "rename_columns",
    label: "Rename columns",
    fields: [
      { key: "mapping", type: "mapping", required: true, placeholder: "old name=new name" },
    ],
  },
  {
    op: "convert_type",
    label: "Convert a column type",
    fields: [
      { key: "column", type: "column", required: true },
      {
        key: "to",
        type: "select",
        options: ["text", "number", "integer", "date", "boolean"],
        default: "number",
      },
    ],
  },
  {
    op: "standardize_dates",
    label: "Standardise dates",
    fields: [
      { key: "column", type: "column", required: true },
      { key: "dayFirst", type: "checkbox", label: "Day comes first (01/02/2024)" },
    ],
  },
  {
    op: "round_numbers",
    label: "Round numbers",
    fields: [
      { key: "column", type: "column", required: true },
      { key: "decimals", type: "number", default: 2 },
    ],
  },
  {
    op: "filter_rows",
    label: "Filter rows",
    fields: [
      { key: "column", type: "column", required: true },
      {
        key: "operator",
        type: "select",
        options: ["eq", "ne", "gt", "gte", "lt", "lte", "contains", "not_contains", "in", "is_null", "not_null"],
        default: "eq",
      },
      { key: "value", type: "text", show: (values) => !["is_null", "not_null"].includes(values.operator) },
    ],
  },
  {
    op: "sort_values",
    label: "Sort rows",
    fields: [
      { key: "column", type: "column", required: true },
      { key: "ascending", type: "checkbox", label: "Ascending", default: true },
    ],
  },
  {
    op: "clip_outliers",
    label: "Clip outliers",
    fields: [
      { key: "column", type: "column", required: true },
      { key: "method", type: "select", options: ["iqr", "zscore"], default: "iqr" },
      { key: "factor", type: "number", default: 1.5 },
    ],
  },
  {
    op: "remove_outlier_rows",
    label: "Remove outlier rows",
    fields: [
      { key: "column", type: "column", required: true },
      { key: "method", type: "select", options: ["iqr", "zscore"], default: "iqr" },
      { key: "factor", type: "number", default: 1.5 },
    ],
  },
  {
    op: "combine_columns",
    label: "Combine columns",
    fields: [
      { key: "columns", type: "columns", required: true },
      { key: "name", type: "text", required: true, default: "combined" },
      { key: "separator", type: "text", default: " " },
    ],
  },
  {
    op: "split_column",
    label: "Split a column",
    fields: [
      { key: "column", type: "column", required: true },
      { key: "separator", type: "text", default: "," },
      { key: "into", type: "text", required: true, placeholder: "part_one, part_two" },
    ],
  },
  {
    op: "add_arithmetic_column",
    label: "Add a calculated column",
    fields: [
      { key: "name", type: "text", required: true, default: "calculated" },
      { key: "left", type: "column", required: true },
      { key: "right", type: "column", required: true },
      { key: "operator", type: "select", options: ["add", "subtract", "multiply", "divide"], default: "add" },
    ],
  },
  {
    op: "scale_column",
    label: "Normalise / standardise",
    fields: [
      { key: "column", type: "column", required: true },
      { key: "method", type: "select", options: ["minmax", "zscore"], default: "minmax" },
    ],
  },
  {
    op: "bin_numeric",
    label: "Bin a numeric column",
    fields: [
      { key: "column", type: "column", required: true },
      { key: "name", type: "text", default: "" , placeholder: "Leave blank to auto-name" },
      { key: "bins", type: "number", default: 5 },
      { key: "labels", type: "select", options: ["index", "range"], default: "index" },
    ],
  },
  {
    op: "encode_categorical",
    label: "Encode a categorical column",
    fields: [
      { key: "column", type: "column", required: true },
      { key: "method", type: "select", options: ["label", "onehot"], default: "label" },
      { key: "name", type: "text", default: "", placeholder: "Leave blank to auto-name" },
    ],
  },
  {
    op: "null_to_empty",
    label: "Turn empty cells into blank text",
    fields: [{ key: "columns", type: "columns" }],
  },
];

const parseMapping = (text) => {
  const entries = String(text || "")
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter(Boolean);
  const mapping = {};

  for (const entry of entries) {
    const index = entry.indexOf("=");

    if (index <= 0) {
      throw new Error(`Use “old=${"new"}” pairs. Could not read “${entry}”.`);
    }

    mapping[entry.slice(0, index).trim()] = entry.slice(index + 1).trim();
  }

  return mapping;
};

const defaultsFor = (tool) => {
  const values = {};

  for (const field of tool?.fields || []) {
    values[field.key] =
      field.default !== undefined
        ? field.default
        : field.type === "columns"
          ? []
          : field.type === "checkbox"
            ? false
            : "";
  }

  return values;
};

/**
 * Builds one validated cleaning operation from a curated tool list.
 * The backend still validates every operation; this is the friendly UI layer.
 */
export default function OperationBuilder({
  columns = [],
  onAdd,
  addLabel = "Apply step",
  busy = false,
  compact = false,
}) {
  const [op, setOp] = useState(TOOLS[0].op);
  const [values, setValues] = useState(() => defaultsFor(TOOLS[0]));
  const [error, setError] = useState("");
  const [showJson, setShowJson] = useState(false);

  const tool = TOOLS.find((item) => item.op === op) || TOOLS[0];

  const chooseTool = (nextOp) => {
    const next = TOOLS.find((item) => item.op === nextOp) || TOOLS[0];
    setOp(next.op);
    setValues(defaultsFor(next));
    setError("");
  };

  const update = (key, value) => {
    setValues((current) => ({ ...current, [key]: value }));
    setError("");
  };

  const build = () => {
    const payload = { op: tool.op };

    for (const field of tool.fields) {
      if (field.show && !field.show(values)) continue;
      const raw = values[field.key];

      if (field.required) {
        const empty =
          raw === undefined ||
          raw === null ||
          raw === "" ||
          (Array.isArray(raw) && !raw.length);

        if (empty) {
          throw new Error(`Choose a value for “${field.label || field.key}”.`);
        }
      }

      if (field.type === "mapping") {
        payload[field.key] = parseMapping(raw);
      } else if (field.type === "number") {
        const parsed = Number(raw);
        payload[field.key] = Number.isFinite(parsed) ? parsed : field.default;
      } else if (field.type === "checkbox") {
        payload[field.key] = Boolean(raw);
      } else if (field.type === "columns") {
        if (Array.isArray(raw) && raw.length) payload[field.key] = raw;
      } else if (field.key === "into") {
        payload[field.key] = String(raw)
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean);
      } else if (raw !== "" && raw !== undefined && raw !== null) {
        payload[field.key] = raw;
      }
    }

    return payload;
  };

  const payload = (() => {
    try {
      return build();
    } catch {
      return null;
    }
  })();

  const submit = () => {
    try {
      const operation = build();
      setError("");
      onAdd?.(operation);

      if (!compact) {
        setValues(defaultsFor(tool));
      }
    } catch (buildError) {
      setError(buildError.message);
    }
  };

  return (
    <div className={compact ? "space-y-3" : "space-y-4"}>
      <SelectField
        label="Operation"
        value={op}
        onChange={chooseTool}
        options={TOOLS.map((item) => ({ value: item.op, label: item.label }))}
      />

      {tool.description && <p className="text-xs leading-5 text-muted">{tool.description}</p>}

      <div className="grid gap-3 sm:grid-cols-2">
        {tool.fields.map((field) => {
          if (field.show && !field.show(values)) return null;

          if (field.type === "columns") {
            return (
              <MultiColumnPicker
                key={field.key}
                label={field.label || "Columns"}
                columns={columns}
                value={values[field.key] || []}
                onChange={(next) => update(field.key, next)}
                hint={field.required ? "Required. Select one or more." : "Leave empty to use all columns."}
                className="sm:col-span-2"
              />
            );
          }

          if (field.type === "column") {
            return (
              <label key={field.key} className="block">
                <FieldLabel>{field.label || "Column"}</FieldLabel>
                <select
                  className={fieldClass}
                  value={values[field.key] || ""}
                  onChange={(event) => update(field.key, event.target.value)}
                >
                  <option value="">Choose a column…</option>
                  {columns.map((column) => (
                    <option key={column} value={column}>{column}</option>
                  ))}
                </select>
              </label>
            );
          }

          if (field.type === "select") {
            return (
              <SelectField
                key={field.key}
                label={field.label || field.key}
                value={values[field.key] ?? field.default ?? field.options[0]}
                onChange={(next) => update(field.key, next)}
                options={field.options}
              />
            );
          }

          if (field.type === "checkbox") {
            return (
              <label key={field.key} className="flex items-center gap-2 self-end rounded-xl border border-line bg-surface-2 px-3 py-2.5 text-sm text-muted">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-[var(--module)]"
                  checked={Boolean(values[field.key])}
                  onChange={(event) => update(field.key, event.target.checked)}
                />
                {field.label || field.key}
              </label>
            );
          }

          if (field.type === "mapping") {
            return (
              <label key={field.key} className="block sm:col-span-2">
                <FieldLabel>{field.label || "Mapping"}</FieldLabel>
                <textarea
                  className={`${fieldClass} h-auto min-h-[76px] py-2`}
                  value={values[field.key] || ""}
                  placeholder={field.placeholder || "old=new, other=value"}
                  onChange={(event) => update(field.key, event.target.value)}
                />
                <span className="mt-1 block text-[11px] text-faint">Separate pairs with commas or new lines.</span>
              </label>
            );
          }

          return (
            <label key={field.key} className="block">
              <FieldLabel>{field.label || field.key}</FieldLabel>
              <input
                className={fieldClass}
                type={field.type === "number" ? "number" : "text"}
                step={field.type === "number" ? "any" : undefined}
                value={values[field.key] ?? ""}
                placeholder={field.placeholder}
                onChange={(event) => update(field.key, event.target.value)}
              />
            </label>
          );
        })}
      </div>

      {payload && (
        <details
          className="rounded-xl border border-line bg-surface-2/60 px-3 py-2 text-xs text-muted"
          open={showJson}
          onToggle={(event) => setShowJson(event.currentTarget.open)}
        >
          <summary className="cursor-pointer select-none text-[11px] font-semibold uppercase tracking-[0.12em] text-faint">
            Operation JSON
          </summary>
          <pre className="mt-2 overflow-x-auto whitespace-pre-wrap text-[11px] text-muted">
            {JSON.stringify(payload, null, 2)}
          </pre>
        </details>
      )}

      {error && <ErrorNote>{error}</ErrorNote>}

      <Button size={compact ? "sm" : "md"} onClick={submit} loading={busy} disabled={busy}>
        {compact ? <Plus size={14} /> : <Wand2 size={15} />} {addLabel}
      </Button>
    </div>
  );
}
