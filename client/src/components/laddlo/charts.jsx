import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { CHART_COLORS } from "./chartUtils";
import { formatValue } from "./formatters";

const axisProps = {
  stroke: "#64748b",
  tick: { fill: "#94a3b8", fontSize: 11 },
  tickLine: false,
  axisLine: { stroke: "#273244" },
};

const tooltipStyle = {
  background: "#0f172a",
  border: "1px solid #273244",
  borderRadius: 12,
  color: "#f8fafc",
  fontSize: 12,
};

const number = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

function BoxPlot({ chart }) {
  const data = chart.data || [];
  const values = data.flatMap((row) =>
    [row.min, row.max].map(number).filter((value) => value !== null)
  );
  const low = values.length ? Math.min(...values) : 0;
  const high = values.length ? Math.max(...values) : 1;
  const span = high - low || 1;
  const width = 720;
  const height = 340;
  const padding = { left: 64, right: 24, top: 24, bottom: 56 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const y = (value) => padding.top + plotHeight - ((number(value) ?? low) - low) / span * plotHeight;
  const step = plotWidth / Math.max(data.length, 1);
  const boxWidth = Math.min(52, step * 0.5);

  return (
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Box plot" className="h-auto w-full">
      <rect width={width} height={height} fill="#0b1020" rx="14" />
      {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
        const value = low + span * (1 - ratio);
        const lineY = padding.top + plotHeight * ratio;
        return (
          <g key={ratio}>
            <line x1={padding.left} x2={width - padding.right} y1={lineY} y2={lineY} stroke="#1d2637" />
            <text x={padding.left - 10} y={lineY + 4} textAnchor="end" fill="#94a3b8" fontSize="10">
              {value.toLocaleString(undefined, { maximumFractionDigits: 1 })}
            </text>
          </g>
        );
      })}

      {data.map((row, index) => {
        const center = padding.left + step * index + step / 2;
        const q1 = y(row.q1);
        const q3 = y(row.q3);
        const median = y(row.median);
        const min = y(row.min);
        const max = y(row.max);
        return (
          <g key={`${row.name}-${index}`}>
            <line x1={center} x2={center} y1={min} y2={max} stroke="#64748b" strokeWidth="1.5" />
            <line x1={center - boxWidth / 2} x2={center + boxWidth / 2} y1={min} y2={min} stroke="#64748b" strokeWidth="1.5" />
            <line x1={center - boxWidth / 2} x2={center + boxWidth / 2} y1={max} y2={max} stroke="#64748b" strokeWidth="1.5" />
            <rect
              x={center - boxWidth / 2}
              y={Math.min(q1, q3)}
              width={boxWidth}
              height={Math.max(2, Math.abs(q3 - q1))}
              rx="4"
              fill="rgba(34,211,238,0.25)"
              stroke="#22d3ee"
            />
            <line x1={center - boxWidth / 2} x2={center + boxWidth / 2} y1={median} y2={median} stroke="#f8fafc" strokeWidth="2" />
            <text x={center} y={height - padding.bottom + 18} textAnchor="end" fill="#94a3b8" fontSize="10" transform={`rotate(-28 ${center} ${height - padding.bottom + 18})`}>
              {String(row.name).slice(0, 18)}
            </text>
            <title>
              {`${row.name}: min ${formatValue(row.min)}, Q1 ${formatValue(row.q1)}, median ${formatValue(row.median)}, Q3 ${formatValue(row.q3)}, max ${formatValue(row.max)}`}
            </title>
          </g>
        );
      })}
    </svg>
  );
}

function CorrelationHeatmap({ chart }) {
  const columns = chart.columns || [];
  const matrix = chart.matrix || [];

  if (!columns.length) {
    return <p className="text-sm text-muted">Not enough numeric columns for a correlation matrix.</p>;
  }

  const colour = (value) => {
    const parsed = number(value);

    if (parsed === null) return "rgba(148,163,184,0.08)";
    const strength = Math.min(1, Math.abs(parsed));
    return parsed >= 0
      ? `rgba(251,113,133,${0.12 + strength * 0.78})`
      : `rgba(34,211,238,${0.12 + strength * 0.78})`;
  };

  return (
    <div className="overflow-x-auto">
      <table className="border-separate border-spacing-0 text-[10px]" style={{ minWidth: 120 + columns.length * 62 }}>
        <thead>
          <tr>
            <th className="sticky left-0 z-10 bg-surface-1 px-2 py-1 text-left text-faint">Column</th>
            {columns.map((column) => (
              <th key={column} className="px-1 py-1 text-center font-medium text-faint">
                <span className="block max-w-[64px] truncate" title={column}>{column}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {matrix.map((row, rowIndex) => (
            <tr key={columns[rowIndex]}>
              <th className="sticky left-0 z-10 max-w-[150px] truncate bg-surface-1 px-2 py-1 text-left font-medium text-muted" title={columns[rowIndex]}>
                {columns[rowIndex]}
              </th>
              {row.map((value, columnIndex) => (
                <td
                  key={`${rowIndex}-${columnIndex}`}
                  className="border border-bg-deep px-1 py-1 text-center text-[10px] font-medium text-white/90"
                  style={{ background: colour(value) }}
                  title={`${columns[rowIndex]} × ${columns[columnIndex]}: ${formatValue(value)}`}
                >
                  {number(value) === null ? "—" : number(value).toFixed(2)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-2 flex items-center gap-3 text-[10px] text-faint">
        <span className="inline-flex items-center gap-1"><span className="h-2.5 w-6 rounded" style={{ background: "rgba(34,211,238,0.8)" }} /> negative</span>
        <span className="inline-flex items-center gap-1"><span className="h-2.5 w-6 rounded" style={{ background: "rgba(251,113,133,0.8)" }} /> positive</span>
        <span>Pearson correlation · −1 to 1</span>
      </div>
    </div>
  );
}

/**
 * Render a chart payload from the Laddlo visualization service.
 */
export default function ChartPreview({ chart, height = 340, empty = "Run the chart to see it here." }) {
  if (!chart) {
    return <p className="rounded-xl border border-dashed border-line bg-surface-2 p-6 text-center text-sm text-muted">{empty}</p>;
  }

  if (chart.type === "heatmap") return <CorrelationHeatmap chart={chart} />;
  if (chart.type === "box") return <BoxPlot chart={chart} />;

  const data = chart.data || [];

  if (!data.length) {
    return <p className="rounded-xl border border-dashed border-line bg-surface-2 p-6 text-center text-sm text-muted">No chartable rows were returned.</p>;
  }

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        {chart.type === "pie" ? (
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" outerRadius="78%" innerRadius="38%" paddingAngle={2}>
              {data.map((entry, index) => (
                <Cell key={entry.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip contentStyle={tooltipStyle} formatter={(value) => formatValue(value)} />
            <Legend wrapperStyle={{ fontSize: 11, color: "#94a3b8" }} />
          </PieChart>
        ) : chart.type === "scatter" ? (
          <ScatterChart margin={{ top: 10, right: 20, bottom: 20, left: 4 }}>
            <CartesianGrid stroke="#1d2637" strokeDasharray="3 3" />
            <XAxis type="number" dataKey="x" name={chart.x || "x"} {...axisProps} />
            <YAxis type="number" dataKey="y" name={chart.y || "y"} {...axisProps} />
            <Tooltip contentStyle={tooltipStyle} cursor={{ strokeDasharray: "3 3" }} formatter={(value) => formatValue(value)} />
            <Scatter data={data} fill={CHART_COLORS[0]} fillOpacity={0.65} />
          </ScatterChart>
        ) : chart.type === "line" || chart.type === "area" ? (
          chart.type === "line" ? (
            <LineChart data={data} margin={{ top: 10, right: 20, bottom: 20, left: 4 }}>
              <CartesianGrid stroke="#1d2637" strokeDasharray="3 3" />
              <XAxis dataKey="name" {...axisProps} interval="preserveStartEnd" minTickGap={24} />
              <YAxis {...axisProps} />
              <Tooltip contentStyle={tooltipStyle} formatter={(value) => formatValue(value)} />
              <Line type="monotone" dataKey="value" stroke={CHART_COLORS[0]} strokeWidth={2} dot={data.length < 40} />
            </LineChart>
          ) : (
            <AreaChart data={data} margin={{ top: 10, right: 20, bottom: 20, left: 4 }}>
              <defs>
                <linearGradient id="laddloArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={CHART_COLORS[0]} stopOpacity={0.45} />
                  <stop offset="100%" stopColor={CHART_COLORS[0]} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#1d2637" strokeDasharray="3 3" />
              <XAxis dataKey="name" {...axisProps} interval="preserveStartEnd" minTickGap={24} />
              <YAxis {...axisProps} />
              <Tooltip contentStyle={tooltipStyle} formatter={(value) => formatValue(value)} />
              <Area type="monotone" dataKey="value" stroke={CHART_COLORS[0]} fill="url(#laddloArea)" strokeWidth={2} />
            </AreaChart>
          )
        ) : (
          <BarChart data={data} margin={{ top: 10, right: 20, bottom: 20, left: 4 }}>
            <CartesianGrid stroke="#1d2637" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="name" {...axisProps} interval={0} height={48} tickFormatter={(value) => String(value).slice(0, 14)} angle={-24} textAnchor="end" />
            <YAxis {...axisProps} />
            <Tooltip contentStyle={tooltipStyle} formatter={(value) => formatValue(value)} />
            <Bar dataKey="value" fill={CHART_COLORS[0]} radius={[6, 6, 0, 0]} />
          </BarChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}

