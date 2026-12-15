/* eslint-disable react-hooks/set-state-in-effect -- the experiment form resets when the active dataset changes. */
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  AlertTriangle,
  Brain,
  CheckCircle2,
  FlaskConical,
  Gauge,
  Loader2,
  Play,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from "lucide-react";

import Button from "../ui/Button";
import Panel from "../shared/Panel";
import { prepareML, trainML } from "../../services/laddloService";
import { fieldClass } from "../../styles/fieldClasses";
import {
  Badge,
  ErrorNote,
  FieldLabel,
  MultiColumnPicker,
  SelectField,
  StatCard,
} from "./ui";
import { formatNumber } from "./formatters";

const ALGORITHMS = {
  regression: [
    { value: "linear_regression", label: "Linear Regression" },
    { value: "decision_tree", label: "Decision Tree" },
    { value: "random_forest", label: "Random Forest" },
  ],
  classification: [
    { value: "logistic_regression", label: "Logistic Regression" },
    { value: "decision_tree", label: "Decision Tree" },
    { value: "random_forest", label: "Random Forest" },
  ],
  clustering: [{ value: "kmeans", label: "K-Means Clustering" }],
};

const metricRows = (metrics = {}) => {
  const rows = [];

  if (metrics.r2 !== undefined && metrics.r2 !== null) rows.push(["R²", Number(metrics.r2).toFixed(4)]);
  if (metrics.rmse !== undefined && metrics.rmse !== null) rows.push(["RMSE", Number(metrics.rmse).toFixed(4)]);
  if (metrics.mae !== undefined && metrics.mae !== null) rows.push(["MAE", Number(metrics.mae).toFixed(4)]);
  if (metrics.accuracy !== undefined && metrics.accuracy !== null) rows.push(["Accuracy", `${(Number(metrics.accuracy) * 100).toFixed(2)}%`]);
  if (metrics.precision !== undefined && metrics.precision !== null) rows.push(["Precision", `${(Number(metrics.precision) * 100).toFixed(2)}%`]);
  if (metrics.recall !== undefined && metrics.recall !== null) rows.push(["Recall", `${(Number(metrics.recall) * 100).toFixed(2)}%`]);
  if (metrics.f1 !== undefined && metrics.f1 !== null) rows.push(["F1", Number(metrics.f1).toFixed(4)]);
  if (metrics.inertia !== undefined && metrics.inertia !== null) rows.push(["Inertia", Number(metrics.inertia).toLocaleString(undefined, { maximumFractionDigits: 2 })]);
  if (metrics.silhouette !== undefined && metrics.silhouette !== null) rows.push(["Silhouette", Number(metrics.silhouette).toFixed(4)]);
  if (metrics.iterations !== undefined) rows.push(["Iterations", metrics.iterations]);

  return rows;
};

export default function MLStudio({ dataset }) {
  const [target, setTarget] = useState("");
  const [problem, setProblem] = useState("auto");
  const [features, setFeatures] = useState([]);
  const [testSize, setTestSize] = useState(0.2);
  const [scale, setScale] = useState(true);
  const [handleMissing, setHandleMissing] = useState("median");
  const [preparation, setPreparation] = useState(null);
  const [training, setTraining] = useState(null);
  const [preparing, setPreparing] = useState(false);
  const [trainingBusy, setTrainingBusy] = useState(false);
  const [algorithm, setAlgorithm] = useState("auto");
  const [k, setK] = useState(3);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState("");

  const columns = dataset?.columnNames || [];

  useEffect(() => {
    setTarget("");
    setProblem("auto");
    setFeatures(columns);
    setPreparation(null);
    setTraining(null);
    setConfirm(false);
    setError("");
  }, [dataset?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const effectiveProblem = preparation?.problem || (problem === "auto" ? null : problem);
  const algorithmOptions = useMemo(() => {
    const list = effectiveProblem ? ALGORITHMS[effectiveProblem] || [] : [];
    return [{ value: "auto", label: "Auto (recommended)" }, ...list];
  }, [effectiveProblem]);

  useEffect(() => {
    if (
      algorithm !== "auto" &&
      effectiveProblem &&
      !(ALGORITHMS[effectiveProblem] || []).some((item) => item.value === algorithm)
    ) {
      setAlgorithm("auto");
    }
  }, [effectiveProblem, algorithm]);

  const spec = () => ({
    target: target || null,
    problem,
    features,
    testSize: Number(testSize) || 0.2,
    scale,
    handleMissing,
    seed: 42,
  });

  const prepare = async () => {
    setPreparing(true);
    setError("");
    setTraining(null);

    try {
      const data = await prepareML(dataset.id, spec());
      setPreparation(data.preparation);
      toast.success("ML preparation complete.");
    } catch (prepareError) {
      setPreparation(null);
      setError(prepareError.message || "Could not prepare the model.");
    } finally {
      setPreparing(false);
    }
  };

  const train = async () => {
    if (!confirm) {
      setError("Confirm that you want to train a model on this data.");
      return;
    }

    setTrainingBusy(true);
    setError("");

    try {
      const data = await trainML(dataset.id, {
        ...spec(),
        confirm: true,
        algorithm: algorithm === "auto" ? null : algorithm,
        k: Number(k) || 3,
      });
      setTraining(data.training);
      toast.success(`${data.training.label || "Model"} trained.`);
    } catch (trainError) {
      setError(trainError.message || "Training failed.");
    } finally {
      setTrainingBusy(false);
    }
  };

  if (!dataset) return null;

  const metrics = training?.metrics || {};
  const importance = (training?.featureImportance || []).filter(
    (item) => item.importance !== null && item.importance !== undefined
  );
  const maxImportance = Math.max(...importance.map((item) => Math.abs(item.importance)), 0.000001);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-amber-400/25 bg-amber-400/10 p-4 text-xs leading-5 text-amber-100">
        <p className="flex items-center gap-2 font-semibold">
          <ShieldAlert size={15} /> Model experiments are optional and always run on a copy of the data
        </p>
        <p className="mt-1">
          Nothing here changes the dataset. Training uses a bounded sample for responsiveness. Results are
          statistical estimates — check the warnings, leakage signals and class balance before trusting them.
        </p>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_1fr]">
        <Panel
          icon={FlaskConical}
          eyebrow="Preparation"
          title="Choose the target and features"
          description="Missing values, encoding and scaling are applied deterministically before any split."
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <SelectField
              label="Target column"
              value={target}
              onChange={(next) => {
                setTarget(next);
                setFeatures(columns.filter((column) => column !== next));
                setPreparation(null);
              }}
              options={[{ value: "", label: "None (clustering)" }, ...columns]}
            />
            <SelectField
              label="Problem type"
              value={problem}
              onChange={setProblem}
              options={[
                { value: "auto", label: "Auto-detect" },
                { value: "regression", label: "Regression (numeric)" },
                { value: "classification", label: "Classification (category)" },
                { value: "clustering", label: "Clustering (no target)" },
              ]}
            />
            <SelectField
              label="Missing values"
              value={handleMissing}
              onChange={setHandleMissing}
              options={[
                { value: "median", label: "Fill numeric with median" },
                { value: "drop", label: "Drop incomplete rows" },
              ]}
            />
            <label className="block">
              <FieldLabel>Test size (10–40%)</FieldLabel>
              <input
                className={fieldClass}
                type="number"
                min="0.1"
                max="0.4"
                step="0.05"
                value={testSize}
                onChange={(event) => setTestSize(event.target.value)}
              />
            </label>
          </div>

          <label className="mt-3 flex items-center gap-2 rounded-xl border border-line bg-surface-2 px-3 py-2.5 text-sm text-muted">
            <input
              type="checkbox"
              className="h-4 w-4 accent-[var(--module)]"
              checked={scale}
              onChange={(event) => setScale(event.target.checked)}
            />
            Standardise numeric features (z-score)
          </label>

          <MultiColumnPicker
            label="Feature columns"
            columns={columns.filter((column) => column !== target)}
            value={features}
            onChange={setFeatures}
            hint={`${features.length} selected. Leave only the columns that would be known before the target.`}
            className="mt-3"
          />

          {error && <div className="mt-3"><ErrorNote>{error}</ErrorNote></div>}

          <div className="mt-3 flex flex-wrap gap-2">
            <Button onClick={prepare} loading={preparing} disabled={preparing || trainingBusy}>
              <Sparkles size={15} /> Prepare features
            </Button>
            {preparation && (
              <Button plain variant="ghost" onClick={() => { setPreparation(null); setTraining(null); }}>
                Reset
              </Button>
            )}
          </div>
        </Panel>

        <Panel
          icon={CheckCircle2}
          eyebrow="Preparation result"
          title="What the model sees"
          description="Leakage and imbalance warnings are generated from the actual columns."
        >
          {!preparation ? (
            <p className="rounded-xl border border-dashed border-line bg-surface-2 p-4 text-sm text-muted">
              Prepare features to see the training/test split, encoded width and warnings.
            </p>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <StatCard label="Problem" value={preparation.problem} />
                <StatCard label="Target" value={preparation.target || "—"} />
                <StatCard label="Train rows" value={formatNumber(preparation.trainRows)} />
                <StatCard label="Test rows" value={formatNumber(preparation.testRows)} />
                <StatCard label="Input columns" value={formatNumber(preparation.featureCount)} hint={`${preparation.encodedFeatureCount} encoded features`} />
                <StatCard label="Rows dropped" value={formatNumber(preparation.droppedRows)} hint={`${formatNumber(preparation.rowsBefore)} before`} tone={preparation.droppedRows > 0 ? "warn" : "good"} />
              </div>

              <div className="flex flex-wrap gap-2">
                <Badge tone="accent">{preparation.handleMissing === "drop" ? "drop incomplete" : "median fill"}</Badge>
                <Badge>{preparation.scaling ? "scaled" : "unscaled"}</Badge>
                {preparation.classBalance?.map((item) => (
                  <Badge key={item.label} tone={preparation.imbalanceRatio !== null && preparation.imbalanceRatio < 0.25 ? "warn" : "neutral"}>
                    {item.label}: {formatNumber(item.count)}
                  </Badge>
                ))}
              </div>

              {(preparation.warnings || []).length > 0 && (
                <ul className="space-y-1.5 rounded-xl border border-amber-400/25 bg-amber-400/10 p-3 text-xs text-amber-100">
                  {preparation.warnings.map((warning, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <AlertTriangle size={12} className="mt-0.5 shrink-0" /> {warning}
                    </li>
                  ))}
                </ul>
              )}

              {(preparation.targetCorrelation || []).length > 0 && (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-faint">Strongest correlations with the target</p>
                  <ul className="mt-2 space-y-1 text-xs text-muted">
                    {preparation.targetCorrelation.slice(0, 6).map((item) => (
                      <li key={item.feature} className="flex items-center justify-between gap-2">
                        <span className="truncate">{item.feature}</span>
                        <span className={Math.abs(item.correlation) > 0.8 ? "text-amber-200" : "text-faint"}>
                          {Number(item.correlation).toFixed(3)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </Panel>
      </div>

      <Panel
        icon={Brain}
        eyebrow="Optional experiment"
        title="Train a model (explicit confirmation required)"
        description="Models are implemented with NumPy and run on a bounded sample. Metrics are reported on the held-out test split."
      >
        <div className="grid gap-3 sm:grid-cols-3">
          <SelectField
            label="Algorithm"
            value={algorithm}
            onChange={setAlgorithm}
            options={algorithmOptions}
          />
          {effectiveProblem === "clustering" && (
            <label className="block">
              <FieldLabel>Clusters (k)</FieldLabel>
              <input
                className={fieldClass}
                type="number"
                min="2"
                max="20"
                value={k}
                onChange={(event) => setK(event.target.value)}
              />
            </label>
          )}
          <div className="flex items-end gap-2">
            <Button
              fullWidth
              onClick={train}
              loading={trainingBusy}
              disabled={trainingBusy || !preparation || !confirm}
            >
              <Play size={15} /> Train model
            </Button>
          </div>
        </div>

        <label className="mt-3 flex items-start gap-2 rounded-xl border border-line bg-surface-2 p-3 text-xs leading-5 text-muted">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4 accent-[var(--module)]"
            checked={confirm}
            onChange={(event) => setConfirm(event.target.checked)}
          />
          I confirm I want to run this experiment. Training does not modify the dataset and no AI writes or executes code.
        </label>

        {!preparation && (
          <p className="mt-2 text-[11px] text-faint">Prepare features first to enable training.</p>
        )}

        {trainingBusy && (
          <p className="mt-3 flex items-center gap-2 text-sm text-muted">
            <Loader2 size={15} className="animate-spin" /> Training and scoring…
          </p>
        )}

        {training && (
          <div className="mt-4 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="accent">{training.label || training.algorithm}</Badge>
              <Badge>{training.problem}</Badge>
              <Badge>{formatNumber(training.rowsUsed)} rows used</Badge>
              {training.target && <Badge>target: {training.target}</Badge>}
              {training.sampleUsed && <Badge tone="warn">bounded sample</Badge>}
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {metricRows(metrics).map(([label, value]) => (
                <StatCard key={label} label={label} value={value} />
              ))}
              {!metricRows(metrics).length && <p className="text-sm text-muted">No scalar metrics were returned for this run.</p>}
            </div>

            {training.problem === "clustering" && (
              <div className="rounded-xl border border-line bg-surface-1 p-3 text-xs text-muted">
                <p className="font-semibold text-ink">Cluster sizes</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(training.clusterSizes || []).map((size, index) => (
                    <Badge key={index}>cluster {index}: {formatNumber(size)}</Badge>
                  ))}
                </div>
              </div>
            )}

            {training.metrics?.confusionMatrix?.length > 0 && (
              <div>
                <p className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-faint">
                  <Gauge size={13} /> Confusion matrix (rows = actual, columns = predicted)
                </p>
                <div className="overflow-x-auto rounded-xl border border-line">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-surface-2 text-[10px] uppercase tracking-[0.1em] text-faint">
                      <tr>
                        <th className="px-3 py-2">Actual \ Predicted</th>
                        {(training.metrics.classLabels || []).map((label) => (
                          <th key={label} className="px-3 py-2">{label}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {training.metrics.confusionMatrix.map((row, index) => (
                        <tr key={index} className="border-t border-line-soft">
                          <th className="px-3 py-2 font-medium text-ink">{training.metrics.classLabels?.[index] ?? index}</th>
                          {row.map((value, cell) => (
                            <td key={cell} className={`px-3 py-2 ${index === cell ? "text-[var(--module-text)]" : "text-muted"}`}>{value}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {importance.length > 0 && (
              <div>
                <p className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-faint">
                  <TrendingUp size={13} /> Feature importance / coefficients
                </p>
                <ul className="space-y-2">
                  {importance.slice(0, 12).map((item) => (
                    <li key={item.feature}>
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="truncate text-muted" title={item.feature}>{item.feature}</span>
                        <span className="shrink-0 text-faint">{Number(item.importance).toLocaleString(undefined, { maximumFractionDigits: 3 })}</span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-2">
                        <div className="h-full rounded-full bg-[var(--module)]" style={{ width: `${Math.max(2, Math.abs(item.importance) / maxImportance * 100)}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-[11px] text-faint">
                  Importance describes how much a feature contributes to this model, not a causal effect.
                </p>
              </div>
            )}

            {(training.warnings || []).length > 0 && (
              <ul className="space-y-1.5 rounded-xl border border-amber-400/25 bg-amber-400/10 p-3 text-xs text-amber-100">
                {training.warnings.map((warning, index) => (
                  <li key={index}>• {warning}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Panel>
    </div>
  );
}
