import { useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  BarChart3,
  ChartArea,
  ChartBar,
  ChartLine,
  ChartPie,
  ChartScatter,
  Download,
  Grid3X3,
  Loader2,
  PanelsTopLeft,
  Sparkles,
} from "lucide-react";

import Button from "../ui/Button";
import Panel from "../shared/Panel";
import ChartPreview from "./charts";
import { downloadChartAsPng } from "./chartUtils";
import { getVisualization } from "../../services/laddloService";
import { fieldClass } from "../../styles/fieldClasses";
import { Badge, ErrorNote, FieldLabel, SelectField } from "./ui";

const TYPES = [
  { value: "bar", label: "Bar", icon: ChartBar },
  { value: "line", label: "Line", icon: ChartLine },
  { value: "area", label: "Area", icon: ChartArea },
  { value: "pie", label: "Pie", icon: ChartPie },
  { value: "histogram", label: "Histogram", icon: BarChart3 },
  { value: "scatter", label: "Scatter", icon: ChartScatter },
  { value: "box", label: "Box", icon: PanelsTopLeft },
  { value: "heatmap", label: "Heatmap", icon: Grid3X3 },
];

const isNumericType = (type) => /int|float|number|double|decimal/i.test(String(type || ""));

export default function VisualizationStudio({ dataset }) {
  const chartRef = useRef(null);
  const columns = useMemo(() => dataset?.columnNames || [], [dataset]);
  const types = useMemo(() => dataset?.profile?.columnTypes || {}, [dataset]);

  const numericColumns = useMemo(
    () => columns.filter((column) => isNumericType(types[column])),
    [columns, types]
  );

  const categoryColumns = useMemo(
    () => columns.filter((column) => !isNumericType(types[column])),
    [columns, types]
  );

  const [type, setType] = useState("bar");
  const [x, setX] = useState(() => categoryColumns[0] || columns[0] || "");
  const [y, setY] = useState(() => numericColumns[0] || "");
  const [aggregation, setAggregation] = useState("sum");
  const [bins, setBins] = useState(20);
  const [title, setTitle] = useState("");
  const [chart, setChart] = useState(null);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");

  const build = async (override = {}) => {
    if (!dataset?.id) return;

    const next = {
      type: override.type ?? type,
      x: override.x ?? x,
      y: override.y ?? y,
      aggregation,
      bins: Number(bins) || 20,
    };

    if (!["heatmap"].includes(next.type) && !next.x) {
      setError("Choose a column for the x-axis.");
      return;
    }

    if (next.type === "scatter" && !next.y) {
      setError("Scatter plots need a numeric y-axis column.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const data = await getVisualization(dataset.id, next);
      setChart(data.chart);
    } catch (buildError) {
      setChart(null);
      setError(buildError.message || "Could not build this chart.");
    } finally {
      setLoading(false);
    }
  };

  const download = async () => {
    if (!chartRef.current) return;

    setDownloading(true);

    try {
      const safe = String(title || `${type}-${x || "chart"}`)
        .replace(/[^0-9a-zA-Z-_]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .toLowerCase() || "laddlo-chart";
      await downloadChartAsPng(chartRef.current, `${safe}.png`);
      toast.success("Chart downloaded as PNG.");
    } catch (downloadError) {
      toast.error(downloadError.message || "Could not download the chart.");
    } finally {
      setDownloading(false);
    }
  };

  if (!dataset) return null;

  const xOptions = ["scatter", "histogram"].includes(type) ? numericColumns : columns;
  const yOptions = numericColumns;
  const activeType = TYPES.find((item) => item.value === type) || TYPES[0];
  const ActiveIcon = activeType.icon;

  return (
    <div className="space-y-5">
      <Panel
        icon={Sparkles}
        eyebrow="Visualisation studio"
        title="Build a chart from the current data"
        description="Aggregations run in Python; the browser only draws the returned series. Download the result as a PNG."
      >
        <div className="flex flex-wrap gap-2">
          {TYPES.map((item) => {
            const Icon = item.icon;
            const active = item.value === type;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => setType(item.value)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                  active
                    ? "border-[var(--module-ring)] bg-[var(--module-soft)] text-[var(--module-text)]"
                    : "border-line bg-surface-1 text-muted hover:bg-surface-2"
                }`}
                aria-pressed={active}
              >
                <Icon size={15} /> {item.label}
              </button>
            );
          })}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {type !== "heatmap" && (
            <SelectField
              label={type === "box" ? "Group by (optional)" : type === "histogram" || type === "scatter" ? "X column" : "Category (x)"}
              value={x}
              onChange={setX}
              options={[{ value: "", label: type === "box" ? "No grouping" : "Choose…" }, ...xOptions]}
            />
          )}

          {!["heatmap", "histogram"].includes(type) && (
            <SelectField
              label={type === "scatter" || type === "box" ? "Y column" : "Value (y, optional)"}
              value={y}
              onChange={setY}
              options={[{ value: "", label: type === "scatter" || type === "box" ? "Choose…" : "Row count" }, ...yOptions]}
            />
          )}

          {!["heatmap", "histogram", "scatter", "box"].includes(type) && (
            <SelectField
              label="Aggregation"
              value={aggregation}
              onChange={setAggregation}
              options={["sum", "mean", "median", "count", "min", "max"]}
            />
          )}

          {type === "histogram" && (
            <label className="block">
              <FieldLabel>Bins</FieldLabel>
              <input
                className={fieldClass}
                type="number"
                min="5"
                max="60"
                value={bins}
                onChange={(event) => setBins(event.target.value)}
              />
            </label>
          )}

          <label className="block">
            <FieldLabel>Chart title</FieldLabel>
            <input
              className={fieldClass}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Optional title"
            />
          </label>

          <div className="flex items-end gap-2">
            <Button fullWidth onClick={() => build()} loading={loading} disabled={loading}>
              <ActiveIcon size={15} /> Draw chart
            </Button>
          </div>
        </div>

        <p className="mt-2 text-[11px] text-faint">
          {type === "heatmap"
            ? "Shows Pearson correlation between all numeric columns."
            : type === "box"
              ? "Compares the five-number summary of a numeric column across groups."
              : type === "scatter"
                ? "Plots complete row pairs and reports their correlation."
                : "Aggregated values come from the current cleaned dataset."}
        </p>

        {error && <div className="mt-3"><ErrorNote>{error}</ErrorNote></div>}
      </Panel>

      <Panel
        icon={ChartBar}
        eyebrow="Preview"
        title={title || `${activeType.label} chart`}
        description={
          chart?.note ||
          "Choose columns and draw the chart. Column labels come from the dataset."
        }
        actions={
          <Button
            plain
            size="sm"
            variant="secondary"
            onClick={download}
            loading={downloading}
            disabled={downloading || !chart}
          >
            <Download size={14} /> PNG
          </Button>
        }
      >
        {loading ? (
          <div className="flex h-[340px] items-center justify-center rounded-xl border border-line bg-surface-2/40">
            <p className="flex items-center gap-2 text-sm text-muted">
              <Loader2 size={16} className="animate-spin" /> Drawing chart…
            </p>
          </div>
        ) : (
          <div ref={chartRef} className="rounded-xl border border-line bg-[#0b1020] p-3">
            <ChartPreview chart={chart} height={360} empty="Draw a chart to see it here." />
          </div>
        )}

        {chart && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-faint">
            <Badge tone="accent">{chart.type}</Badge>
            {chart.rowsAnalyzed !== undefined && <span>{chart.rowsAnalyzed.toLocaleString()} rows analysed</span>}
            {chart.x && <span>x: {chart.x}</span>}
            {chart.y && <span>y: {chart.y}</span>}
            {chart.correlation !== undefined && chart.correlation !== null && (
              <Badge tone={Math.abs(chart.correlation) >= 0.5 ? "info" : "neutral"}>
                r = {Number(chart.correlation).toFixed(3)}
              </Badge>
            )}
          </div>
        )}

        {chart?.correlation !== undefined && chart?.correlation !== null && (
          <p className="mt-2 text-[11px] leading-4 text-faint">
            Correlation describes how closely the two variables move together. It is not proof of cause and effect.
          </p>
        )}
      </Panel>
    </div>
  );
}
