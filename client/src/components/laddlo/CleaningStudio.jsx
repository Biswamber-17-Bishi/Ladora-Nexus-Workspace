import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  ArrowRight,
  CheckCircle2,
  History,
  ListChecks,
  RotateCcw,
  Sparkles,
  Wand2,
} from "lucide-react";

import Button from "../ui/Button";
import Panel from "../shared/Panel";
import OperationBuilder from "./OperationBuilder";
import {
  applyCleaning,
  planCleaning,
  resetDataset,
} from "../../services/laddloService";
import { fieldAreaClass } from "../../styles/fieldClasses";
import { Badge, EmptyHint, ErrorNote, SuccessNote } from "./ui";
import { formatNumber } from "./formatters";

const dateLabel = (value) => {
  if (!value) return "—";

  try {
    return new Date(value).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
};

const qualityTone = (before, after) => {
  if (before === null || before === undefined || after === null || after === undefined) return "neutral";
  if (after > before) return "good";
  if (after < before) return "warn";
  return "neutral";
};

export default function CleaningStudio({ dataset, onChanged }) {
  const [instruction, setInstruction] = useState("");
  const [plan, setPlan] = useState(null);
  const [planning, setPlanning] = useState(false);
  const [applying, setApplying] = useState(false);
  const [singleBusy, setSingleBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(null);
  const [resetting, setResetting] = useState(false);

  const columns = useMemo(() => dataset?.columnNames || [], [dataset]);
  const history = dataset?.history || [];

  const profile = dataset?.profile || {};
  const numericColumns = useMemo(
    () =>
      columns.filter((column) =>
        /int|float|number|double|decimal/i.test(String(profile.columnTypes?.[column] || ""))
      ),
    [columns, profile.columnTypes]
  );

  const requestPlan = async () => {
    if (!instruction.trim()) {
      setError("Describe the cleaning you want, for example “Fill missing Revenue with the median and drop duplicates”.");
      return;
    }

    setPlanning(true);
    setError("");
    setNotice(null);

    try {
      const data = await planCleaning(dataset.id, instruction.trim());
      setPlan(data.plan);
    } catch (planError) {
      setError(planError.message || "Could not build a plan.");
    } finally {
      setPlanning(false);
    }
  };

  const applyPlan = async () => {
    if (!plan?.operations?.length) return;

    setApplying(true);
    setError("");
    setNotice(null);

    try {
      const data = await applyCleaning(dataset.id, {
        instruction: instruction.trim() || plan.explanation || "AI cleaning plan",
        explanation: plan.explanation,
        operations: plan.operations,
      });
      toast.success("Cleaning plan applied.");
      setNotice({
        title: "Plan applied",
        rows: data.after,
        results: data.results || [],
        warnings: data.warnings || [],
      });
      setPlan(null);
      setInstruction("");
      onChanged?.(data.dataset);
    } catch (applyError) {
      setError(applyError.message || "Could not apply the plan.");
    } finally {
      setApplying(false);
    }
  };

  const applySingle = async (operation) => {
    setSingleBusy(true);
    setError("");
    setNotice(null);

    try {
      const data = await applyCleaning(dataset.id, {
        instruction: "Manual cleaning step",
        operations: [operation],
      });
      toast.success("Cleaning step applied.");
      setNotice({
        title: "Step applied",
        rows: data.after,
        results: data.results || [],
        warnings: data.warnings || [],
      });
      onChanged?.(data.dataset);
    } catch (applyError) {
      setError(applyError.message || "Could not apply this step.");
    } finally {
      setSingleBusy(false);
    }
  };

  const reset = async () => {
    const confirmed = window.confirm(
      "Restore the original uploaded data? Every cleaning step in this dataset's history will be removed. This cannot be undone."
    );

    if (!confirmed) return;

    setResetting(true);
    setError("");

    try {
      const restored = await resetDataset(dataset.id);
      toast.success("Original dataset restored.");
      setPlan(null);
      setNotice({ title: "Dataset restored", rows: { rows: restored?.rows }, results: [], warnings: [] });
      onChanged?.(restored);
    } catch (resetError) {
      setError(resetError.message || "Could not restore the dataset.");
    } finally {
      setResetting(false);
    }
  };

  if (!dataset) return null;

  return (
    <div className="space-y-5">
      <div className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
        <Panel
          icon={Sparkles}
          eyebrow="AI cleaning"
          title="Describe the cleaning in plain language"
          description="Laddlo turns your instruction into a validated operation plan. Nothing runs until you press Apply."
        >
          <textarea
            className={`${fieldAreaClass} min-h-[112px]`}
            value={instruction}
            onChange={(event) => setInstruction(event.target.value)}
            placeholder="e.g. Fill missing Sales with the median, trim the Region column, standardise dates and remove duplicate orders."
          />

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button onClick={requestPlan} loading={planning} disabled={planning || applying}>
              <Wand2 size={15} /> Build plan
            </Button>
            {plan && (
              <Button plain variant="secondary" onClick={() => setPlan(null)}>
                Clear plan
              </Button>
            )}
            <span className="text-[11px] text-faint">
              {formatNumber(dataset.rows)} rows · {columns.length} columns
            </span>
          </div>

          {plan && (
            <div className="mt-4 rounded-2xl border border-line bg-surface-2/60 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-ink">Proposed plan</p>
                <Badge tone="accent">{plan.operations?.length || 0} step(s)</Badge>
              </div>

              {plan.explanation && (
                <p className="mt-2 text-sm leading-6 text-muted">{plan.explanation}</p>
              )}

              <ol className="mt-3 space-y-2">
                {(plan.operations || []).map((operation, index) => (
                  <li
                    key={index}
                    className="rounded-xl border border-line bg-surface-1 p-3 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--module-soft)] text-[10px] font-semibold text-[var(--module-text)]">
                        {index + 1}
                      </span>
                      <span className="font-medium text-ink">
                        {plan.labels?.[index] || operation.op}
                      </span>
                    </div>
                    <pre className="mt-1.5 overflow-x-auto whitespace-pre-wrap text-[11px] text-muted">
                      {JSON.stringify(operation, null, 2)}
                    </pre>
                  </li>
                ))}
              </ol>

              {(plan.warnings || []).length > 0 && (
                <ul className="mt-3 space-y-1 text-xs text-amber-200">
                  {plan.warnings.map((warning, index) => (
                    <li key={index}>• {warning}</li>
                  ))}
                </ul>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                <Button onClick={applyPlan} loading={applying} disabled={applying}>
                  <CheckCircle2 size={15} /> Apply plan
                </Button>
                <Button plain variant="ghost" onClick={() => setPlan(null)} disabled={applying}>
                  Discard
                </Button>
              </div>
            </div>
          )}

          {planning && (
            <p className="mt-3 text-xs text-muted">Asking Ladora to plan the steps…</p>
          )}
        </Panel>

        <Panel
          icon={ListChecks}
          eyebrow="Manual tools"
          title="Apply one precise step"
          description="Every operation is validated and applied by the Python service, then the dataset is re-profiled."
        >
          <OperationBuilder
            columns={columns}
            onAdd={applySingle}
            addLabel="Apply this step"
            busy={singleBusy}
          />
          {numericColumns.length === 0 && (
            <p className="mt-3 text-[11px] text-faint">
              This dataset has no numeric columns, so statistical fills and scaling will be skipped.
            </p>
          )}
        </Panel>
      </div>

      {error && <ErrorNote>{error}</ErrorNote>}

      {notice && (
        <SuccessNote>
          <div>
            <p className="font-semibold">{notice.title}</p>
            <p className="mt-0.5 text-xs">
              {notice.rows?.rows !== undefined
                ? `${formatNumber(notice.rows.rows)} rows${notice.rows.columns !== undefined ? ` · ${notice.rows.columns} columns` : ""}`
                : "Dataset updated."}
            </p>
            {(notice.results || []).length > 0 && (
              <ul className="mt-2 space-y-1 text-xs">
                {notice.results.map((result, index) => (
                  <li key={index}>• {result.note || result.label}</li>
                ))}
              </ul>
            )}
            {(notice.warnings || []).length > 0 && (
              <ul className="mt-2 space-y-1 text-xs text-amber-200">
                {notice.warnings.map((warning, index) => (
                  <li key={index}>• {warning}</li>
                ))}
              </ul>
            )}
          </div>
        </SuccessNote>
      )}

      <Panel
        icon={History}
        eyebrow="Audit trail"
        title="Cleaning history"
        description="Each applied change is recorded with row counts and the quality score before and after. Restoring the original wipes this history."
        actions={
          <Button
            plain
            size="sm"
            variant="secondary"
            onClick={reset}
            loading={resetting}
            disabled={resetting}
          >
            <RotateCcw size={14} /> Restore original
          </Button>
        }
      >
        {!history.length ? (
          <EmptyHint
            icon={History}
            title="No cleaning steps yet"
            description="Use the AI plan or a manual tool above. The original file is always kept, so you can restore it at any time."
          />
        ) : (
          <ol className="space-y-3">
            {history.map((entry, index) => (
              <li key={`${entry.appliedAt || index}-${index}`} className="rounded-2xl border border-line bg-surface-1 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink">
                      {index + 1}. {entry.instruction || "Cleaning step"}
                    </p>
                    <p className="mt-0.5 text-[11px] text-faint">
                      {dateLabel(entry.appliedAt)} · {entry.steps || 0} step(s) ·{" "}
                      {formatNumber(entry.rowsBefore)} → {formatNumber(entry.rowsAfter)} rows
                    </p>
                  </div>
                  <Badge tone={qualityTone(entry.qualityBefore, entry.qualityAfter)}>
                    {entry.qualityBefore ?? "—"} → {entry.qualityAfter ?? "—"} quality
                  </Badge>
                </div>

                {entry.explanation && (
                  <p className="mt-2 text-xs leading-5 text-muted">{entry.explanation}</p>
                )}

                {(entry.results || []).length > 0 && (
                  <ul className="mt-2 space-y-1 text-xs text-muted">
                    {entry.results.map((result, resultIndex) => (
                      <li key={resultIndex} className="flex items-start gap-2">
                        <ArrowRight size={12} className="mt-0.5 shrink-0 text-[var(--module-text)]" />
                        <span>{result.note || result.label}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {(entry.warnings || []).length > 0 && (
                  <ul className="mt-2 space-y-1 text-xs text-amber-200">
                    {entry.warnings.map((warning, warningIndex) => (
                      <li key={warningIndex}>• {warning}</li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ol>
        )}
      </Panel>
    </div>
  );
}
