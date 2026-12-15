/* eslint-disable react-hooks/set-state-in-effect -- analysis and form state intentionally reset/refresh when the active dataset changes. */
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  BarChart3,
  Brain,
  Clock3,
  Grid3X3,
  Loader2,
  RefreshCw,
  Sigma,
  Sparkles,
  Table2,
} from "lucide-react";

import Button from "../ui/Button";
import Panel from "../shared/Panel";
import ChartPreview from "./charts";
import { getAnalysis, getInsights } from "../../services/laddloService";
import {
  Badge,
  EmptyHint,
  ErrorNote,
  InsightCard,
  SelectField,
  StatCard,
} from "./ui";
import { formatNumber, formatValue } from "./formatters";

const isNumericType = (type) => /int|float|number|double|decimal/i.test(String(type || ""));

const numericCell = (value) =>
  value === null || value === undefined ? "—" : Number(value).toLocaleString(undefined, { maximumFractionDigits: 3 });

export default function AnalysisStudio({ dataset }) {
  const [analysis, setAnalysis] = useState(null);
  const [insights, setInsights] = useState(null);
  const [narrative, setNarrative] = useState("");
  const [loading, setLoading] = useState(false);
  const [explaining, setExplaining] = useState(false);
  const [error, setError] = useState("");
  const [groupBy, setGroupBy] = useState("");
  const [metric, setMetric] = useState("");
  const [aggregation, setAggregation] = useState("mean");

  const columns = useMemo(() => dataset?.columnNames || [], [dataset]);
  const types = useMemo(() => dataset?.profile?.columnTypes || {}, [dataset]);

  const numericColumns = useMemo(
    () => columns.filter((column) => isNumericType(types[column])),
    [columns, types]
  );

  const categoricalColumns = useMemo(
    () => columns.filter((column) => !isNumericType(types[column])),
    [columns, types]
  );

  useEffect(() => {
    setGroupBy("");
    setMetric(numericColumns[0] || "");
    setAnalysis(null);
    setInsights(null);
    setNarrative("");
  }, [dataset?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const load = async (options = {}) => {
    if (!dataset?.id) return;

    setLoading(true);
    setError("");

    try {
      const nextGroup = options.groupBy ?? groupBy;
      const nextMetric = options.metric ?? metric;
      const nextAggregation = options.aggregation ?? aggregation;
      const data = await getAnalysis(dataset.id, {
        groupBy: nextGroup || null,
        metric: nextGroup ? nextMetric || null : null,
        aggregation: nextAggregation,
      });
      setAnalysis(data.analysis);
      setInsights(data.insights);
    } catch (loadError) {
      setError(loadError.message || "Could not run the analysis.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (dataset?.id) load({ groupBy: "", metric: numericColumns[0] || "" });
  }, [dataset?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const explain = async () => {
    setExplaining(true);
    setError("");

    try {
      const data = await getInsights(dataset.id, true);
      setNarrative(data.narrative || "");
      setInsights(data);
      toast.success("AI summary ready.");
    } catch (explainError) {
      setError(explainError.message || "Could not generate the summary.");
    } finally {
      setExplaining(false);
    }
  };

  if (!dataset) return null;

  const profile = dataset.profile || {};
  const statistics = analysis?.statistics || [];
  const numericStats = statistics.filter((item) => item.mean !== undefined && item.mean !== null);
  const categorical = analysis?.categorical || [];
  const correlation = analysis?.correlation || {};
  const timeSeries = analysis?.timeSeries;
  const group = analysis?.group;

  const heatmap =
    correlation.columns?.length > 0
      ? { type: "heatmap", columns: correlation.columns, matrix: correlation.matrix }
      : null;

  const groupChart =
    group?.data?.length > 0
      ? {
          type: "bar",
          data: group.data.map((item) => ({ name: String(item.group ?? "(missing)"), value: item.value })),
        }
      : null;

  const timeChart =
    timeSeries?.data?.length > 2
      ? {
          type: "line",
          data: timeSeries.data.map((point) => ({ name: point.period, value: point.value })),
        }
      : null;

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Rows analysed" value={formatNumber(analysis?.shape?.rows ?? dataset.rows)} hint="Current cleaned table" />
        <StatCard label="Numeric columns" value={formatNumber(numericColumns.length)} hint={`${categoricalColumns.length} text/date columns`} />
        <StatCard label="Missing cells" value={formatNumber(profile.missingTotal ?? 0)} hint={`${formatNumber(profile.duplicateRows ?? 0)} duplicate rows`} tone={profile.missingTotal > 0 ? "warn" : "good"} />
        <StatCard label="Computed insights" value={formatNumber(insights?.count ?? 0)} hint="Rule-based, from this dataset" />
      </div>

      <Panel
        icon={Sigma}
        eyebrow="Exploratory analysis"
        title="Descriptive statistics and group comparisons"
        description="Every number is computed by pandas on the current dataset. Use group-by to compare segments."
        actions={
          <Button plain size="sm" variant="secondary" onClick={() => load()} loading={loading}>
            <RefreshCw size={14} /> Recompute
          </Button>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <SelectField
            label="Group by"
            value={groupBy}
            onChange={setGroupBy}
            options={[{ value: "", label: "No grouping" }, ...columns]}
          />
          <SelectField
            label="Metric"
            value={metric}
            onChange={setMetric}
            options={[{ value: "", label: "Row count" }, ...numericColumns]}
          />
          <SelectField
            label="Aggregation"
            value={aggregation}
            onChange={setAggregation}
            options={["mean", "sum", "median", "count", "min", "max", "std"]}
          />
          <div className="flex items-end">
            <Button fullWidth onClick={() => load()} loading={loading}>
              <BarChart3 size={15} /> Run analysis
            </Button>
          </div>
        </div>

        {error && <div className="mt-3"><ErrorNote>{error}</ErrorNote></div>}

        {loading && (
          <p className="mt-4 flex items-center gap-2 text-sm text-muted">
            <Loader2 size={15} className="animate-spin" /> Computing statistics…
          </p>
        )}
      </Panel>

      {analysis && (
        <>
          <div className="grid gap-5 xl:grid-cols-2">
            <Panel icon={Table2} eyebrow="Numeric summary" title="Descriptive statistics">
              {!numericStats.length ? (
                <p className="text-sm text-muted">No numeric columns were found in this dataset.</p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-line">
                  <table className="w-full text-left text-xs" style={{ minWidth: 620 }}>
                    <thead className="bg-surface-2 text-[10px] uppercase tracking-[0.1em] text-faint">
                      <tr>
                        {["Column", "Count", "Missing", "Mean", "Median", "Std", "Min", "Max", "Q1", "Q3"].map((header) => (
                          <th key={header} className="whitespace-nowrap px-2.5 py-2 font-semibold">{header}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {numericStats.map((item) => (
                        <tr key={item.column} className="border-t border-line-soft">
                          <td className="whitespace-nowrap px-2.5 py-2 font-medium text-ink">{item.column}</td>
                          <td className="px-2.5 py-2 text-muted">{formatNumber(item.count)}</td>
                          <td className="px-2.5 py-2 text-muted">{formatNumber(item.missing)}</td>
                          <td className="px-2.5 py-2 text-muted">{numericCell(item.mean)}</td>
                          <td className="px-2.5 py-2 text-muted">{numericCell(item.median)}</td>
                          <td className="px-2.5 py-2 text-muted">{numericCell(item.std)}</td>
                          <td className="px-2.5 py-2 text-muted">{numericCell(item.min)}</td>
                          <td className="px-2.5 py-2 text-muted">{numericCell(item.max)}</td>
                          <td className="px-2.5 py-2 text-muted">{numericCell(item.q1)}</td>
                          <td className="px-2.5 py-2 text-muted">{numericCell(item.q3)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <p className="mt-2 text-[11px] text-faint">
                Missing values are excluded from each column's statistics. Standard deviation uses the sample formula.
              </p>
            </Panel>

            <Panel icon={Grid3X3} eyebrow="Relationships" title="Correlation matrix">
              {heatmap ? (
                <>
                  <ChartPreview chart={heatmap} />
                  <p className="mt-2 text-[11px] leading-4 text-faint">
                    Correlation measures how two numeric columns move together, from −1 to +1. It does not prove that one causes the other.
                  </p>
                </>
              ) : (
                <p className="text-sm text-muted">At least two numeric columns with variation are needed for a correlation matrix.</p>
              )}
            </Panel>
          </div>

          {group && (
            <Panel icon={BarChart3} eyebrow="Comparison" title={`${group.aggregation} of ${group.metric || "rows"} by ${group.by}`}>
              {groupChart ? <ChartPreview chart={{ ...groupChart, x: group.by, y: group.metric }} /> : <p className="text-sm text-muted">No grouped values were returned.</p>}
              <p className="mt-2 text-[11px] text-faint">
                Top {group.data?.length || 0} of {group.groups} groups. Sorted by the selected aggregation.
              </p>
            </Panel>
          )}

          {timeChart && (
            <Panel icon={Clock3} eyebrow="Trend" title={`${timeSeries.aggregation} of ${timeSeries.valueColumn || "rows"} over time`}>
              <ChartPreview chart={timeChart} />
              <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-faint">
                <span>Date column: {timeSeries.dateColumn}</span>
                <span>Frequency: {timeSeries.frequency}</span>
                <Badge tone={Number(timeSeries.growthPct) >= 0 ? "good" : "warn"}>
                  {timeSeries.growthPct === null || timeSeries.growthPct === undefined
                    ? "growth n/a"
                    : `${timeSeries.growthPct > 0 ? "+" : ""}${timeSeries.growthPct}% first → last`}
                </Badge>
              </div>
            </Panel>
          )}

          <Panel icon={Table2} eyebrow="Categories" title="Frequency summaries">
            {!categorical.length ? (
              <p className="text-sm text-muted">No low-cardinality text columns were found.</p>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {categorical.map((item) => (
                  <div key={item.column} className="rounded-2xl border border-line bg-surface-1 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-ink" title={item.column}>{item.column}</p>
                      <Badge>{item.unique} unique</Badge>
                    </div>
                    <p className="mt-0.5 text-[11px] text-faint">{item.missing} missing</p>
                    <ul className="mt-3 space-y-2">
                      {(item.top || []).slice(0, 6).map((entry) => (
                        <li key={String(entry.value)}>
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="truncate text-muted" title={formatValue(entry.value)}>{formatValue(entry.value)}</span>
                            <span className="shrink-0 text-faint">{entry.count} · {entry.pct}%</span>
                          </div>
                          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-2">
                            <div className="h-full rounded-full bg-[var(--module)]" style={{ width: `${Math.min(100, Math.max(2, entry.pct))}%` }} />
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </>
      )}

      {!analysis && !loading && (
        <EmptyHint
          icon={BarChart3}
          title="Run the analysis"
          description="Compute descriptive statistics, correlations, categorical frequencies, trends and group comparisons from the current dataset."
          action={<Button onClick={() => load()} loading={loading}><BarChart3 size={15} /> Run analysis</Button>}
        />
      )}

      <Panel
        icon={Brain}
        eyebrow="Business insights"
        title="Grounded findings"
        description="Rule-based findings from the computed data. Laddlo can add a short narrative without inventing numbers."
        actions={
          <Button plain size="sm" variant="secondary" onClick={explain} loading={explaining} disabled={explaining || !dataset?.id}>
            <Sparkles size={14} /> Explain with AI
          </Button>
        }
      >
        {narrative && (
          <div className="mb-4 rounded-xl border border-[var(--module-ring)] bg-[var(--module-soft)] p-4 text-sm leading-6 text-ink">
            {narrative}
          </div>
        )}

        {!(insights?.insights || []).length ? (
          <p className="text-sm text-muted">No notable patterns were detected yet. Run the analysis or apply cleaning steps first.</p>
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {insights.insights.map((insight) => (
              <InsightCard key={insight.id || insight.title} insight={insight} />
            ))}
          </div>
        )}
        <p className="mt-3 text-[11px] leading-4 text-faint">
          Correlation is not causation. Treat segment differences as hypotheses to test, not proof of an effect.
        </p>
      </Panel>
    </div>
  );
}
