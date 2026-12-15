import { useState } from "react";
import toast from "react-hot-toast";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  History,
  Layers,
  ListChecks,
  Play,
  RotateCcw,
  Trash2,
  Undo2,
  Wand2,
} from "lucide-react";

import Button from "../ui/Button";
import Panel from "../shared/Panel";
import OperationBuilder from "./OperationBuilder";
import {
  planCleaning,
  runWorkflow,
  undoLastStep,
} from "../../services/laddloService";
import { fieldAreaClass } from "../../styles/fieldClasses";
import { Badge, EmptyHint, ErrorNote, SuccessNote } from "./ui";
import { formatNumber } from "./formatters";

const DESTRUCTIVE = new Set([
  "drop_columns",
  "drop_missing",
  "filter_rows",
  "remove_outlier_rows",
  "drop_duplicates",
]);

const prettify = (value) =>
  String(value || "step")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());

const newId = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `step-${Date.now()}-${Math.random().toString(16).slice(2)}`;

export default function WorkflowStudio({ dataset, onChanged }) {
  const [steps, setSteps] = useState([]);
  const [instruction, setInstruction] = useState("");
  const [explanation, setExplanation] = useState("");
  const [planning, setPlanning] = useState(false);
  const [running, setRunning] = useState(false);
  const [undoing, setUndoing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(null);
  const [runResult, setRunResult] = useState(null);

  const columns = dataset?.columnNames || [];
  const history = (dataset?.history || []).filter(
    (entry) => entry.source === "workflow" || entry.source === "clean"
  );

  const addStep = (operation) => {
    setSteps((current) => [...current, { id: newId(), operation }]);
    setNotice(null);
  };

  const move = (index, direction) => {
    setSteps((current) => {
      const next = [...current];
      const target = index + direction;

      if (target < 0 || target >= next.length) return current;

      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const remove = (index) => {
    setSteps((current) => current.filter((_, item) => item !== index));
  };

  const buildPlan = async () => {
    if (!instruction.trim()) {
      setError("Describe the workflow you want Laddlo to build.");
      return;
    }

    setPlanning(true);
    setError("");
    setNotice(null);

    try {
      const data = await planCleaning(dataset.id, instruction.trim());
      const operations = data.plan?.operations || [];
      setSteps(
        operations.map((operation) => ({ id: newId(), operation }))
      );
      setExplanation(data.plan?.explanation || "");
      toast.success(`${operations.length} workflow step(s) planned.`);
    } catch (planError) {
      setError(planError.message || "Could not build the workflow.");
    } finally {
      setPlanning(false);
    }
  };

  const execute = async () => {
    if (!steps.length) {
      setError("Add at least one workflow step.");
      return;
    }

    const destructive = steps.filter((step) => DESTRUCTIVE.has(step.operation.op));

    if (destructive.length) {
      const confirmed = window.confirm(
        `This workflow includes ${destructive.length} destructive step(s) that can remove rows or columns. A snapshot is saved so you can undo it. Continue?`
      );

      if (!confirmed) return;
    }

    setRunning(true);
    setError("");
    setNotice(null);
    setRunResult(null);

    try {
      const data = await runWorkflow(dataset.id, {
        instruction: instruction.trim() || "Workflow",
        explanation,
        operations: steps.map((step) => step.operation),
      });
      toast.success("Workflow executed.");
      setRunResult(data);
      setNotice({
        title: "Workflow completed",
        message: `${data.before?.rows ?? "—"} → ${data.after?.rows ?? "—"} rows. A snapshot was saved, so you can undo this run.`,
      });
      onChanged?.(data.dataset);
    } catch (runError) {
      setError(runError.message || "The workflow failed.");
    } finally {
      setRunning(false);
    }
  };

  const undo = async () => {
    const confirmed = window.confirm(
      "Undo the most recent recorded cleaning step and restore the previous snapshot?"
    );

    if (!confirmed) return;

    setUndoing(true);
    setError("");

    try {
      const restored = await undoLastStep(dataset.id);
      toast.success("Last step undone.");
      setNotice({
        title: "Step undone",
        message: `Restored to ${formatNumber(restored?.rows)} rows.`,
      });
      setRunResult(null);
      onChanged?.(restored);
    } catch (undoError) {
      setError(undoError.message || "Could not undo the last step.");
    } finally {
      setUndoing(false);
    }
  };

  if (!dataset) return null;

  return (
    <div className="space-y-5">
      <div className="grid gap-5 xl:grid-cols-[1fr_1fr]">
        <Panel
          icon={Wand2}
          eyebrow="Generate"
          title="Build a workflow from an instruction"
          description="Laddlo proposes an ordered set of validated steps. Edit the order or content before anything runs."
        >
          <textarea
            className={`${fieldAreaClass} min-h-[104px]`}
            value={instruction}
            onChange={(event) => setInstruction(event.target.value)}
            placeholder="e.g. Trim Region, fill missing Sales by product with the median, remove duplicate orders, then sort by date."
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <Button onClick={buildPlan} loading={planning} disabled={planning || running}>
              <Wand2 size={15} /> Generate steps
            </Button>
            {steps.length > 0 && (
              <Button plain variant="ghost" onClick={() => { setSteps([]); setExplanation(""); }}>
                Clear workflow
              </Button>
            )}
          </div>

          {explanation && (
            <p className="mt-3 rounded-xl border border-line bg-surface-2/60 p-3 text-xs leading-5 text-muted">
              {explanation}
            </p>
          )}
        </Panel>

        <Panel
          icon={ListChecks}
          eyebrow="Add manually"
          title="Append a precise step"
          description="Use the same validated operations as the cleaning studio."
        >
          <OperationBuilder
            columns={columns}
            onAdd={addStep}
            addLabel="Add to workflow"
            compact
          />
        </Panel>
      </div>

      {error && <ErrorNote>{error}</ErrorNote>}

      {notice && (
        <SuccessNote>
          <div>
            <p className="font-semibold">{notice.title}</p>
            <p className="mt-0.5 text-xs">{notice.message}</p>
          </div>
        </SuccessNote>
      )}

      <Panel
        icon={Layers}
        eyebrow="Ordered steps"
        title={`Workflow (${steps.length} step${steps.length === 1 ? "" : "s"})`}
        description="Steps run top to bottom. Reorder them, remove one, or add more before executing."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              plain
              size="sm"
              variant="secondary"
              onClick={undo}
              loading={undoing}
              disabled={undoing || running}
            >
              <Undo2 size={14} /> Undo last step
            </Button>
            <Button size="sm" onClick={execute} loading={running} disabled={running || !steps.length}>
              <Play size={14} /> Execute workflow
            </Button>
          </div>
        }
      >
        {!steps.length ? (
          <EmptyHint
            icon={ListChecks}
            title="No workflow steps yet"
            description="Generate steps from an instruction or append one manually. Steps execute in order and each result is reported separately."
          />
        ) : (
          <ol className="space-y-2">
            {steps.map((step, index) => {
              const state = runResult?.steps?.find((item) => item.step === index + 1);
              return (
                <li key={step.id} className="rounded-xl border border-line bg-surface-1 p-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex min-w-0 items-start gap-2">
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--module-soft)] text-[11px] font-semibold text-[var(--module-text)]">
                        {index + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-ink">
                          {prettify(step.operation.op)}
                        </p>
                        <pre className="mt-1 overflow-x-auto whitespace-pre-wrap text-[11px] text-muted">
                          {JSON.stringify(step.operation, null, 2)}
                        </pre>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-1">
                      {state && (
                        <Badge tone={state.status === "success" ? "good" : state.status === "failed" ? "danger" : "neutral"}>
                          {state.status}
                        </Badge>
                      )}
                      <Button plain size="icon" variant="ghost" onClick={() => move(index, -1)} disabled={index === 0 || running} aria-label="Move step up">
                        <ArrowUp size={14} />
                      </Button>
                      <Button plain size="icon" variant="ghost" onClick={() => move(index, 1)} disabled={index === steps.length - 1 || running} aria-label="Move step down">
                        <ArrowDown size={14} />
                      </Button>
                      <Button plain size="icon" variant="dangerGhost" onClick={() => remove(index)} disabled={running} aria-label="Remove step">
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  </div>

                  {state?.note && (
                    <p className={`mt-2 text-xs ${state.status === "failed" ? "text-rose-200" : "text-muted"}`}>
                      {state.note}
                    </p>
                  )}
                </li>
              );
            })}
          </ol>
        )}

        {runResult && (
          <div className="mt-4 space-y-2 rounded-xl border border-line bg-surface-2/60 p-3 text-xs text-muted">
            <p className="font-semibold text-ink">
              Last run: {runResult.before?.rows} → {runResult.after?.rows} rows · {runResult.results?.length || 0} step(s) succeeded
            </p>
            {(runResult.results || []).map((result, index) => (
              <p key={index} className="flex items-start gap-2">
                <ArrowRight size={12} className="mt-0.5 shrink-0 text-[var(--module-text)]" />
                {result.note || result.label}
              </p>
            ))}
            {(runResult.warnings || []).length > 0 && (
              <ul className="space-y-1 text-amber-200">
                {runResult.warnings.map((warning, index) => (
                  <li key={index}>• {warning}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Panel>

      <Panel
        icon={History}
        eyebrow="History"
        title="Applied steps and workflow runs"
        description="Newest last. Each recorded step can be undone in reverse order; “Restore original” in the cleaning studio wipes all history."
      >
        {!history.length ? (
          <p className="text-sm text-muted">Nothing has been applied to this dataset yet.</p>
        ) : (
          <ul className="space-y-2">
            {history.map((entry, index) => (
              <li key={`${entry.appliedAt}-${index}`} className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-line bg-surface-1 p-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink">{entry.instruction || "Cleaning step"}</p>
                  <p className="text-[11px] text-faint">
                    {entry.source || "clean"} · {entry.steps || 0} step(s) · {formatNumber(entry.rowsBefore)} → {formatNumber(entry.rowsAfter)} rows
                  </p>
                  {(entry.warnings || []).length > 0 && (
                    <p className="mt-1 text-[11px] text-amber-200">{entry.warnings[0]}</p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Badge tone={entry.qualityAfter >= entry.qualityBefore ? "good" : "warn"}>
                    {entry.qualityBefore ?? "—"} → {entry.qualityAfter ?? "—"}
                  </Badge>
                  {index === history.length - 1 && entry.snapshotPath && (
                    <Button plain size="sm" variant="secondary" onClick={undo} loading={undoing} disabled={undoing}>
                      <RotateCcw size={13} /> Undo
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
