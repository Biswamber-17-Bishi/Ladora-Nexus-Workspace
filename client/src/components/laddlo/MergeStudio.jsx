/* eslint-disable react-hooks/set-state-in-effect -- join keys reset when the active dataset or selection changes. */
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  CheckCircle2,
  GitMerge,
  Loader2,
  Plus,
  Table2,
} from "lucide-react";

import Button from "../ui/Button";
import Panel from "../shared/Panel";
import { fieldClass } from "../../styles/fieldClasses";
import { getDataset, mergeDatasets } from "../../services/laddloService";
import {
  Badge,
  DataTable,
  EmptyHint,
  ErrorNote,
  FieldLabel,
  SelectField,
  StatCard,
} from "./ui";
import { formatBytes, formatNumber } from "./formatters";

const MAX_JOIN_DATASETS = 4;

export default function MergeStudio({ datasets = [], activeId, onMerged }) {
  const [selected, setSelected] = useState(() => (activeId ? [activeId] : []));
  const [details, setDetails] = useState({});
  const [mode, setMode] = useState("join");
  const [how, setHow] = useState("inner");
  const [leftKey, setLeftKey] = useState("");
  const [rightKey, setRightKey] = useState("");
  const [axis, setAxis] = useState("rows");
  const [dropDuplicates, setDropDuplicates] = useState(false);
  const [name, setName] = useState("");
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setSelected(activeId ? [activeId] : []);
    setPreview(null);
    setResult(null);
    setError("");
  }, [activeId]);

  useEffect(() => {
    let cancelled = false;

    const missing = selected.filter((id) => !details[id]);

    if (!missing.length) return undefined;

    Promise.all(
      missing.map((id) =>
        getDataset(id)
          .then((dataset) => [id, dataset])
          .catch(() => [id, null])
      )
    ).then((entries) => {
      if (cancelled) return;
      setDetails((current) => {
        const next = { ...current };
        for (const [id, dataset] of entries) if (dataset) next[id] = dataset;
        return next;
      });
    });

    return () => {
      cancelled = true;
    };
  }, [selected, details]);

  useEffect(() => {
    const left = details[selected[0]];
    if (left?.columnNames?.length && !left.columnNames.includes(leftKey)) {
      setLeftKey(left.columnNames[0]);
    }
    const right = details[selected[1]];
    if (right?.columnNames?.length && !right.columnNames.includes(rightKey)) {
      const guess =
        right.columnNames.find((column) => column === leftKey) ||
        right.columnNames[0];
      setRightKey(guess);
    }
  }, [selected, details]); // eslint-disable-line react-hooks/exhaustive-deps

  const leftColumns = details[selected[0]]?.columnNames || [];
  const rightColumns = details[selected[1]]?.columnNames || [];
  const selectedDatasets = selected.map((id) => datasets.find((item) => item.id === id)).filter(Boolean);

  const toggle = (id) => {
    setPreview(null);
    setResult(null);
    setError("");
    setSelected((current) => {
      if (current.includes(id)) return current.filter((item) => item !== id);
      if (current.length >= MAX_JOIN_DATASETS) {
        toast.error(`Select at most ${MAX_JOIN_DATASETS} datasets at once.`);
        return current;
      }
      return [...current, id];
    });
  };

  const payload = () => ({
    datasetIds: selected,
    mode,
    how,
    leftKey: mode === "join" ? leftKey : null,
    rightKey: mode === "join" ? rightKey : null,
    axis,
    dropDuplicates,
    name: name.trim() || "merged-dataset",
  });

  const run = async (previewOnly) => {
    if (selected.length < 2) {
      setError("Select at least two datasets to merge.");
      return;
    }

    if (mode === "join" && (!leftKey || !rightKey)) {
      setError("Choose the join key on both sides.");
      return;
    }

    previewOnly ? setLoading(true) : setSaving(true);
    setError("");

    try {
      const data = await mergeDatasets({ ...payload(), previewOnly });

      if (previewOnly) {
        setPreview(data.preview);
        setResult(null);
        toast.success("Preview computed. Nothing was saved.");
      } else {
        setResult(data.dataset);
        setPreview(null);
        toast.success("Merged dataset saved.");
        onMerged?.(data.dataset);
      }
    } catch (runError) {
      setError(runError.message || "The merge failed.");
    } finally {
      setLoading(false);
      setSaving(false);
    }
  };

  const previewRows = useMemo(() => {
    if (!preview?.preview) return [];
    return preview.preview;
  }, [preview]);

  return (
    <div className="space-y-5">
      <Panel
        icon={GitMerge}
        eyebrow="Dataset merging"
        title="Join or concatenate datasets"
        description="Pick two to four of your own datasets. Preview the exact result before saving a new merged dataset; the originals are never overwritten."
      >
        <div className="grid gap-3 md:grid-cols-2">
          {datasets.map((dataset) => {
            const checked = selected.includes(dataset.id);
            const index = selected.indexOf(dataset.id);
            return (
              <button
                key={dataset.id}
                type="button"
                onClick={() => toggle(dataset.id)}
                className={`flex items-start gap-3 rounded-xl border p-3 text-left transition-colors ${
                  checked
                    ? "border-[var(--module-ring)] bg-[var(--module-soft)]"
                    : "border-line bg-surface-1 hover:bg-surface-2"
                }`}
                aria-pressed={checked}
              >
                <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold ${checked ? "border-[var(--module)] bg-[var(--module)] text-bg-deep" : "border-line text-faint"}`}>
                  {checked ? index + 1 : ""}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-ink">{dataset.originalName}</span>
                  <span className="mt-0.5 block text-[11px] text-muted">
                    {formatNumber(dataset.rows)} rows · {dataset.columns} columns · {dataset.kind || "dataset"}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <SelectField
            label="Mode"
            value={mode}
            onChange={(next) => { setMode(next); setPreview(null); }}
            options={[
              { value: "join", label: "Join on a key" },
              { value: "concat", label: "Concatenate" },
            ]}
          />

          {mode === "join" ? (
            <>
              <SelectField
                label="Join type"
                value={how}
                onChange={setHow}
                options={[
                  { value: "inner", label: "Inner (matching rows only)" },
                  { value: "left", label: "Left (keep first dataset)" },
                  { value: "right", label: "Right (keep last dataset)" },
                  { value: "outer", label: "Outer (keep everything)" },
                ]}
              />
              <SelectField
                label="Key in first dataset"
                value={leftKey}
                onChange={setLeftKey}
                options={leftColumns.length ? leftColumns : [{ value: "", label: "Load a dataset first" }]}
              />
              <SelectField
                label="Key in other dataset(s)"
                value={rightKey}
                onChange={setRightKey}
                options={rightColumns.length ? rightColumns : [{ value: "", label: "Select two datasets" }]}
              />
            </>
          ) : (
            <>
              <SelectField
                label="Concatenate"
                value={axis}
                onChange={setAxis}
                options={[
                  { value: "rows", label: "Stack rows (append)" },
                  { value: "columns", label: "Place columns side by side" },
                ]}
              />
              <label className="block">
                <FieldLabel>New dataset name</FieldLabel>
                <input className={fieldClass} value={name} onChange={(event) => setName(event.target.value)} placeholder="merged-dataset" />
              </label>
            </>
          )}

          {mode === "join" && (
            <label className="block">
              <FieldLabel>New dataset name</FieldLabel>
              <input className={fieldClass} value={name} onChange={(event) => setName(event.target.value)} placeholder="merged-dataset" />
            </label>
          )}
        </div>

        <label className="mt-3 flex items-center gap-2 rounded-xl border border-line bg-surface-2 px-3 py-2.5 text-sm text-muted">
          <input
            type="checkbox"
            className="h-4 w-4 accent-[var(--module)]"
            checked={dropDuplicates}
            onChange={(event) => setDropDuplicates(event.target.checked)}
          />
          Remove duplicate rows after merging
        </label>

        <div className="mt-3 flex flex-wrap gap-2">
          <Button onClick={() => run(true)} loading={loading} disabled={loading || saving}>
            <Table2 size={15} /> Preview result
          </Button>
          <Button plain variant="moduleSoft" onClick={() => run(false)} loading={saving} disabled={loading || saving || !preview}>
            <Plus size={15} /> Save merged dataset
          </Button>
          {result && (
            <Button plain variant="ghost" onClick={() => { setResult(null); setPreview(null); onMerged?.(result); }}>
              <CheckCircle2 size={14} /> Open merged dataset
            </Button>
          )}
        </div>

        {!preview && !result && (
          <p className="mt-2 text-[11px] text-faint">
            Saving is enabled after a successful preview, so you can inspect rows and columns first.
          </p>
        )}

        {error && <div className="mt-3"><ErrorNote>{error}</ErrorNote></div>}
      </Panel>

      {!datasets.length && (
        <EmptyHint
          icon={GitMerge}
          title="Upload at least two datasets"
          description="Merging combines datasets you already own. Upload another file first, then return here."
        />
      )}

      {selectedDatasets.length > 0 && selectedDatasets.length < 2 && (
        <p className="rounded-xl border border-line bg-surface-2 p-3 text-xs text-muted">
          Select one more dataset to enable merging.
        </p>
      )}

      {preview && (
        <Panel icon={Table2} eyebrow="Preview (not saved)" title="Merged result preview">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Rows after merge" value={formatNumber(preview.rowsAfter)} hint={`${(preview.rowsBefore || []).map((value) => formatNumber(value)).join(" + ")} before`} />
            <StatCard label="Columns" value={formatNumber(preview.columnCount)} hint={`${preview.numericColumns} numeric`} />
            <StatCard label="Missing cells" value={formatNumber(preview.missingCells)} tone={preview.missingCells > 0 ? "warn" : "good"} />
            <StatCard label="Memory" value={formatBytes(preview.sizeBytes)} hint={`${preview.rowsKeptPct ?? "—"}% of input rows kept`} />
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <Badge tone="accent">{preview.mode}</Badge>
            {preview.how && <Badge>{preview.how} join</Badge>}
            {(preview.keys || []).map((key) => <Badge key={key}>key: {key}</Badge>)}
            <Badge>{preview.columnNames?.length || 0} output columns</Badge>
          </div>

          {preview.note && <p className="mt-2 text-xs text-muted">{preview.note}</p>}

          {(preview.warnings || []).length > 0 && (
            <ul className="mt-2 space-y-1 rounded-xl border border-amber-400/25 bg-amber-400/10 p-3 text-xs text-amber-100">
              {preview.warnings.map((warning, index) => <li key={index}>• {warning}</li>)}
            </ul>
          )}

          <div className="mt-4">
            <DataTable columns={preview.columnNames || []} rows={previewRows} empty="The merged dataset is empty." />
          </div>
        </Panel>
      )}

      {saving && (
        <p className="flex items-center gap-2 text-sm text-muted">
          <Loader2 size={15} className="animate-spin" /> Saving the merged dataset…
        </p>
      )}

      {result && (
        <Panel icon={CheckCircle2} eyebrow="Saved" title="Merged dataset created">
          <div className="grid gap-3 sm:grid-cols-3">
            <StatCard label="Name" value={result.originalName} />
            <StatCard label="Rows" value={formatNumber(result.rows)} />
            <StatCard label="Columns" value={formatNumber(result.columns)} />
          </div>
          <p className="mt-3 text-xs text-muted">
            The merged dataset has its own history and quality profile. Your source datasets are unchanged.
          </p>
          <div className="mt-3">
            <Button onClick={() => onMerged?.(result)}>
              <CheckCircle2 size={15} /> Open it in the workspace
            </Button>
          </div>
        </Panel>
      )}
    </div>
  );
}
