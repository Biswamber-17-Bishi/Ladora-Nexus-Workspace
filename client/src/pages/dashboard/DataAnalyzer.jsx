import { useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  AlertCircle,
  BarChart3,
  Bot,
  ChartArea,
  ChartBar,
  ChartLine,
  ChartPie,
  ChartScatter,
  CheckCircle2,
  Columns3,
  Copy,
  Database,
  FileSpreadsheet,
  Loader2,
  Rows3,
  Send,
  Sigma,
  Sparkles,
  Trash2,
  Upload,
  User,
  Wand2,
  X,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

import Button from "../../components/ui/Button";
import PageHeader from "../../components/shared/PageHeader";
import Panel from "../../components/shared/Panel";
import ModuleShell from "../../components/shared/ModuleShell";
import LanguageSelect from "../../components/shared/LanguageSelect";
import { fieldClass, fieldAreaClass } from "../../styles/fieldClasses";
import translatorService from "../../services/translatorService";
import { getOutputLanguage } from "../../lib/outputLanguage";
import { getLanguage } from "../../data/languages";

// FastAPI data-analyzer service base URL. Defaults to the local service;
// override with VITE_DATA_ANALYZER_URL at build time for other environments.
const ANALYZER_API =
  import.meta.env.VITE_DATA_ANALYZER_URL || "http://127.0.0.1:8000";

const ANALYZER_UNREACHABLE_MESSAGE =
  "The local data engine is starting or offline. Ladora Nexus retries " +
  "automatically; reload in a moment, and check the server console if this persists.";

// fetch() rejects with a generic "Failed to fetch" when the service is down
// or the browser blocks the response (CORS). Surface an actionable message.
const analyzerFetch = async (path, options) => {
  try {
    return await fetch(`${ANALYZER_API}${path}`, options);
  } catch {
    throw new Error(ANALYZER_UNREACHABLE_MESSAGE);
  }
};

const CHART_TYPES = [
  { value: "bar", label: "Bar", icon: ChartBar },
  { value: "line", label: "Line", icon: ChartLine },
  { value: "area", label: "Area", icon: ChartArea },
  { value: "pie", label: "Pie", icon: ChartPie },
  { value: "scatter", label: "Scatter", icon: ChartScatter },
];

const MODULE_PALETTE = [
  "#22d3ee",
  "#818cf8",
  "#34d399",
  "#fbbf24",
  "#e879f9",
  "#60a5fa",
  "#f97316",
  "#f43f5e",
];

const isNumericType = (type) => {
  const value = String(type || "").toLowerCase();

  return (
    value.includes("int") ||
    value.includes("float") ||
    value.includes("number") ||
    value.includes("double") ||
    value.includes("decimal")
  );
};

const formatNumber = (value) => {
  const number = Number(value);

  if (!Number.isFinite(number)) return "—";

  if (Math.abs(number) >= 1_000_000)
    return `${(number / 1_000_000).toFixed(1)}M`;

  if (Math.abs(number) >= 10_000)
    return `${(number / 1_000).toFixed(1)}k`;

  return number.toLocaleString(undefined, {
    maximumFractionDigits: 2,
  });
};

const TOOLTIP_STYLE = {
  backgroundColor: "var(--color-surface-1)",
  border: "1px solid var(--color-line)",
  borderRadius: "12px",
  color: "var(--color-ink)",
  fontSize: "12px",
};

const AXIS_PROPS = {
  stroke: "var(--color-muted)",
  tick: { fontSize: 11, fill: "var(--color-muted)" },
  tickLine: false,
  axisLine: { stroke: "var(--color-line)" },
};

const chartValueLabel = (aggregation, yColumn) =>
  aggregation === "count" ? "Count" : yColumn || "Value";

/**
 * Silent translation helper for the Ask-Your-Data box. The local analysis
 * engine understands English, so questions are normalised to English and the
 * answer is translated back to the user's language. Failures are non-fatal.
 */
const translateSilently = async (text, targetLanguage) => {
  if (!text?.trim()) return text;

  try {
    const res = await translatorService.translate({
      text,
      sourceLanguage: "auto",
      targetLanguage,
      save: false,
    });

    return res?.translation?.translatedText?.trim() || text;
  } catch {
    return text;
  }
};

export default function DataAnalyzer() {
  // ==========================================
  // Dataset States
  // ==========================================

  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [analysisData, setAnalysisData] = useState(null);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);

  // ==========================================
  // Chart States
  // ==========================================

  const [chartType, setChartType] = useState("bar");
  const [xColumn, setXColumn] = useState("");
  const [yColumn, setYColumn] = useState("");
  const [aggregation, setAggregation] = useState("sum");

  const [chartData, setChartData] = useState([]);
  const [chartGenerated, setChartGenerated] = useState(false);

  const [chartLoading, setChartLoading] = useState(false);
  const [rowsAnalyzed, setRowsAnalyzed] = useState(0);

  // ==========================================
  // Ask Your Data States
  // ==========================================

  const [question, setQuestion] = useState("");
  const [askLoading, setAskLoading] = useState(false);
  const [chatHistory, setChatHistory] = useState([]);
  const [askError, setAskError] = useState("");

  // ==========================================
  // Profile selection
  // ==========================================

  const [statColumn, setStatColumn] = useState("");
  const [categoryColumn, setCategoryColumn] = useState("");

  const fileInputRef = useRef(null);

  // ==========================================
  // Derived dataset shapes
  // ==========================================

  const allColumns = useMemo(
    () => analysisData?.summary?.columnInfo || [],
    [analysisData]
  );

  const numericColumns = useMemo(
    () => allColumns.filter((column) => isNumericType(column.type)),
    [allColumns]
  );

  const statistics = useMemo(
    () => analysisData?.analysis?.statistics?.statistics || {},
    [analysisData]
  );

  // Identifier-like columns (row ids, keys, codes) would make "average
  // Order_ID" style suggestions noise, so keep meaningful measures first.
  const looksLikeIdentifier = useMemo(() => {
    const rowCount = analysisData?.summary?.rows ?? 0;

    return (column) =>
      /(^|_)(id|key|code|index)$/i.test(column.name) ||
      (rowCount > 1 && Number(column.unique) >= rowCount);
  }, [analysisData]);

  const statisticColumns = useMemo(
    () =>
      Object.keys(statistics).sort(
        (a, b) =>
          Number(looksLikeIdentifier({ name: a })) -
          Number(looksLikeIdentifier({ name: b }))
      ),
    [statistics, looksLikeIdentifier]
  );

  const categorical = useMemo(
    () => analysisData?.analysis?.categorical?.columns || {},
    [analysisData]
  );
  const categoricalColumns = Object.keys(categorical);

  const correlationMatrix =
    analysisData?.analysis?.correlations?.matrix || {};
  const correlationColumns = Object.keys(correlationMatrix).slice(0, 6);

  const missingColumns = useMemo(() => {
    const columns = analysisData?.analysis?.missingValues?.columns || [];

    return [...columns]
      .filter((column) => column.missingCount > 0)
      .sort((a, b) => b.missingCount - a.missingCount)
      .slice(0, 6);
  }, [analysisData]);

  const overview = useMemo(() => {
    const rows = analysisData?.summary?.rows ?? 0;
    const columns = analysisData?.summary?.columns ?? 0;
    const missing = analysisData?.summary?.totalMissingValues ?? 0;

    const cells = rows * columns;
    const completeness = cells > 0 ? 100 - (missing / cells) * 100 : 100;

    const categoricalCount = categoricalColumns.length;
    const numericCount = numericColumns.length;
    const otherCount = Math.max(0, columns - numericCount - categoricalCount);

    return {
      rows,
      columns,
      missing,
      completeness,
      numericCount,
      categoricalCount,
      otherCount,
    };
  }, [
    analysisData,
    categoricalColumns.length,
    numericColumns.length,
  ]);

  const donutGradient = useMemo(() => {
    const total = overview.columns || 1;

    const numericEnd = (overview.numericCount / total) * 100;
    const categoricalEnd =
      numericEnd + (overview.categoricalCount / total) * 100;

    return `conic-gradient(
      #22d3ee 0% ${numericEnd}%,
      #818cf8 ${numericEnd}% ${categoricalEnd}%,
      #475569 ${categoricalEnd}% 100%
    )`;
  }, [overview]);

  const activeStat = useMemo(() => {
    if (!statisticColumns.length) return null;

    const name = statisticColumns.includes(statColumn)
      ? statColumn
      : statisticColumns[0];

    const values = statistics[name] || {};

    const min = Number(values.min);
    const max = Number(values.max);
    const mean = Number(values.mean);
    const median = Number(values["50%"]);

    const span = Number.isFinite(max - min) && max !== min ? max - min : 0;

    const position = (value) => {
      if (!Number.isFinite(value) || span === 0) return 50;
      return Math.min(
        100,
        Math.max(0, ((value - min) / span) * 100)
      );
    };

    return {
      name,
      values,
      min,
      max,
      mean,
      median,
      meanPosition: position(mean),
      medianPosition: position(median),
    };
  }, [statColumn, statisticColumns, statistics]);

  const activeCategory = useMemo(() => {
    if (!categoricalColumns.length) return null;

    const name = categoricalColumns.includes(categoryColumn)
      ? categoryColumn
      : categoricalColumns[0];

    const data = categorical[name] || {};

    const totals = (data.topValues || []).reduce(
      (sum, item) => sum + item.count,
      0
    );

    const maxCount = Math.max(
      1,
      ...(data.topValues || []).map((item) => item.count)
    );

    return {
      name,
      data,
      totals,
      maxCount,
    };
  }, [categorical, categoricalColumns, categoryColumn]);

  const insightNumericColumn =
    numericColumns.find((column) => !looksLikeIdentifier(column))?.name ||
    numericColumns[0]?.name;

  const insightCategoryColumn =
    allColumns.find(
      (column) =>
        !isNumericType(column.type) && !looksLikeIdentifier(column)
    )?.name || allColumns[0]?.name;

  const exampleQuestions = [
    "How many rows are there?",
    insightNumericColumn
      ? `What is the average ${insightNumericColumn}?`
      : null,
    insightNumericColumn
      ? `What is the highest ${insightNumericColumn}?`
      : null,
    insightNumericColumn
      ? `What is the lowest ${insightNumericColumn}?`
      : null,
    insightNumericColumn ? `What is the total ${insightNumericColumn}?` : null,
    insightCategoryColumn
      ? `What are the unique ${insightCategoryColumn}?`
      : null,
  ].filter(Boolean);

  const getChartTitle = () => {
    if (aggregation === "count") {
      return `Count by ${xColumn || "category"}`;
    }

    const aggregationLabel = {
      sum: "Total",
      average: "Average",
      min: "Minimum",
      max: "Maximum",
    };

    return `${aggregationLabel[aggregation] || aggregation} ${
      yColumn || "value"
    } by ${xColumn || "category"}`;
  };

  // ==========================================
  // Receive File
  // ==========================================

  const resetDerived = () => {
    setChartData([]);
    setChartGenerated(false);
    setChartLoading(false);

    setXColumn("");
    setYColumn("");
    setAggregation("sum");

    setRowsAnalyzed(0);

    setQuestion("");
    setChatHistory([]);
    setAskError("");
    setAskLoading(false);

    setStatColumn("");
    setCategoryColumn("");
  };

  const acceptFile = (file) => {
    if (!file) return;

    const extension = file.name.split(".").pop()?.toLowerCase();
    const allowedExtensions = ["csv", "xlsx", "xls"];

    if (!allowedExtensions.includes(extension)) {
      setError("Unsupported file type. Please select CSV, XLSX or XLS.");
      return;
    }

    setSelectedFile(file);
    setAnalysisData(null);
    resetDerived();
    setError("");
  };

  const handleFileChange = (event) => {
    acceptFile(event.target.files?.[0]);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragging(false);
    acceptFile(event.dataTransfer.files?.[0]);
  };

  // ==========================================
  // Remove File
  // ==========================================

  const handleRemoveFile = () => {
    setSelectedFile(null);
    setAnalysisData(null);
    resetDerived();
    setError("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // ==========================================
  // Analyze Dataset
  // ==========================================

  const handleAnalyze = async () => {
    if (!selectedFile) {
      setError("Please select a dataset first.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      setAnalysisData(null);
      resetDerived();

      const formData = new FormData();
      formData.append("file", selectedFile);

      const response = await analyzerFetch("/api/data/upload", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Failed to analyze dataset.");
      }

      setAnalysisData(data);
      toast.success("Dataset analyzed.");
    } catch (err) {
      console.error("Data Analyzer Error:", err);
      setError(err.message || "Unable to connect to Data Analyzer.");
      toast.error(err.message || "Unable to analyze the dataset.");
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // Generate Visualization
  // Uses FULL dataset through Python backend
  // ==========================================

  const handleGenerateChart = async () => {
    if (!analysisData?.dataset?.id) {
      setError("Dataset ID is missing. Please analyze the dataset again.");
      return;
    }

    if (!xColumn) {
      setError("Please select an X-axis column.");
      return;
    }

    if (aggregation !== "count" && !yColumn) {
      setError("Please select a Y-axis/value column.");
      return;
    }

    try {
      setChartLoading(true);
      setChartGenerated(false);
      setError("");

      const response = await analyzerFetch("/api/data/visualize", {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          datasetId: analysisData.dataset.id,
          xColumn,
          yColumn: aggregation === "count" ? null : yColumn,
          aggregation,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Failed to generate visualization.");
      }

      if (!data.data || !Array.isArray(data.data) || data.data.length === 0) {
        throw new Error("No visualization data was generated.");
      }

      setChartData(data.data);
      setRowsAnalyzed(data.totalRowsAnalyzed || 0);
      setChartGenerated(true);
    } catch (err) {
      console.error("Visualization Error:", err);

      setChartData([]);
      setChartGenerated(false);
      setError(err.message || "Failed to generate visualization.");
      toast.error(err.message || "Failed to generate visualization.");
    } finally {
      setChartLoading(false);
    }
  };

  // ==========================================
  // Ask Dataset
  // ==========================================

  const handleAskData = async (customQuestion = null) => {
    const finalQuestion =
      typeof customQuestion === "string"
        ? customQuestion.trim()
        : question.trim();

    if (!analysisData?.dataset?.id) {
      setAskError("Please analyze a dataset before asking questions.");
      return;
    }

    if (!finalQuestion) {
      setAskError("Please enter a question about your dataset.");
      return;
    }

    if (askLoading) {
      return;
    }

    try {
      setAskLoading(true);
      setAskError("");

      const outputLanguage = getOutputLanguage();
      const needsTranslation = outputLanguage !== "en";

      // The local engine is English-first: translate the question in, then
      // translate the answer back out.
      const questionForEngine = needsTranslation
        ? await translateSilently(finalQuestion, "English")
        : finalQuestion;

      const response = await analyzerFetch("/api/data/ask", {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          datasetId: analysisData.dataset.id,
          question: questionForEngine,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Failed to ask the dataset.");
      }

      let answer =
        data?.result?.answer || "I could not generate an answer.";

      if (needsTranslation) {
        answer = await translateSilently(
          answer,
          getLanguage(outputLanguage).name
        );
      }

      setChatHistory((previousHistory) => [
        ...previousHistory,
        {
          id:
            typeof crypto !== "undefined" && crypto.randomUUID
              ? crypto.randomUUID()
              : `${Date.now()}-${Math.random()}`,
          question: finalQuestion,
          answer,
          type: data?.result?.type || "answer",
          result: data?.result || null,
        },
      ]);

      setQuestion("");
    } catch (err) {
      console.error("Ask Data Error:", err);

      setAskError(err.message || "Unable to ask the dataset.");
    } finally {
      setAskLoading(false);
    }
  };

  const handleQuestionKeyDown = (event) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      handleAskData();
    }
  };

  const handleClearChat = () => {
    setChatHistory([]);
    setQuestion("");
    setAskError("");
  };

  const copyDatasetId = async () => {
    try {
      await navigator.clipboard.writeText(analysisData.dataset.id);
      toast.success("Dataset ID copied.");
    } catch {
      toast.error("Could not copy dataset ID.");
    }
  };

  // ==========================================
  // Render
  // ==========================================

  return (
    <ModuleShell module="data" className="space-y-6 text-ink">
      <PageHeader
        eyebrow="Analytics studio"
        icon={BarChart3}
        title="Make the numbers make sense"
        description="Drop a spreadsheet and get an instant profile — column make-up, data quality, correlations, charts, and answers in plain language."
        actions={
          <>
            <LanguageSelect
              id="data-language"
              label="Answer language"
              title="Questions are translated for the analysis engine and answers come back in this language"
            />
            {analysisData && (
              <span className="module-chip inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium">
                <Database size={14} aria-hidden="true" />
                {analysisData.dataset?.originalName}
              </span>
            )}
          </>
        }
      />

      {/* Upload */}
      <Panel
        icon={FileSpreadsheet}
        title={selectedFile ? "Ready to analyze" : "Upload a dataset"}
        description="CSV, XLSX or XLS · processed by the local analysis engine."
        actions={
          selectedFile && (
            <Button
              plain
              variant="dangerGhost"
              size="icon"
              type="button"
              onClick={handleRemoveFile}
              disabled={loading}
              aria-label="Remove dataset"
              title="Remove dataset"
            >
              <X size={18} />
            </Button>
          )
        }
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,.xlsx,.xls"
          onChange={handleFileChange}
          className="sr-only"
          aria-label="Choose dataset file"
        />

        {!selectedFile ? (
          <label
            htmlFor="da-dataset-file"
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-6 py-10 text-center transition-colors focus-within:border-[var(--module)] focus-within:bg-[var(--module-soft)] ${
              dragging
                ? "border-[var(--module)] bg-[var(--module-soft)]"
                : "border-line bg-bg-deep/30 hover:border-[var(--module-ring)]"
            }`}
          >
            <span className="module-icon mb-4 flex h-14 w-14 items-center justify-center rounded-2xl">
              <Upload size={24} aria-hidden="true" />
            </span>
            <p className="text-sm font-semibold text-ink">
              Drop a file here or browse
            </p>
            <p className="mt-1 text-xs text-faint">
              We profile types, missing values, correlations, and top categories
              automatically.
            </p>
            <input
              id="da-dataset-file"
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={handleFileChange}
              className="sr-only"
            />

            <span className="mt-4 inline-flex items-center gap-2 rounded-lg border border-line bg-surface-2 px-3 py-1.5 text-xs font-medium text-muted">
              <FileSpreadsheet size={14} aria-hidden="true" />
              Choose file
            </span>
          </label>
        ) : (
          <div className="rounded-xl border border-line bg-bg-deep/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
                  <FileSpreadsheet size={22} aria-hidden="true" />
                </span>

                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">
                    {selectedFile.name}
                  </p>
                  <p className="text-xs text-faint">
                    {(selectedFile.size / 1024).toFixed(2)} KB ·{" "}
                    {analysisData ? "Analyzed" : "Pending analysis"}
                  </p>
                </div>
              </div>

              <Button
                plain
                variant="module"
                size="md"
                type="button"
                onClick={handleAnalyze}
                disabled={loading}
                loading={loading}
                leftIcon={<Sparkles size={16} />}
              >
                {loading
                  ? "Analyzing…"
                  : analysisData
                    ? "Re-analyze"
                    : "Analyze dataset"}
              </Button>
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-3 flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 text-sm text-red-300"
          >
            <AlertCircle size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
      </Panel>

      {analysisData && (
        <>
          {/* Overview KPIs */}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                icon: Rows3,
                label: "Rows",
                value: formatNumber(overview.rows),
                hint: "records parsed",
              },
              {
                icon: Columns3,
                label: "Columns",
                value: overview.columns,
                hint: `${overview.numericCount} numeric`,
              },
              {
                icon: Sigma,
                label: "Missing cells",
                value: formatNumber(overview.missing),
                hint:
                  overview.missing === 0
                    ? "none — clean data"
                    : `${overview.completeness.toFixed(1)}% complete`,
              },
              {
                icon: Wand2,
                label: "Categories",
                value: overview.categoricalCount,
                hint: "text columns profiled",
              },
            ].map((kpi) => {
              const Icon = kpi.icon;

              return (
                <div
                  key={kpi.label}
                  className="module-surface flex items-start gap-3 p-4"
                >
                  <span className="module-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
                    <Icon size={18} aria-hidden="true" />
                  </span>

                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-faint">
                      {kpi.label}
                    </p>
                    <p className="mt-0.5 text-2xl font-bold tracking-tight text-ink">
                      {kpi.value}
                    </p>
                    <p className="truncate text-[11px] text-faint">{kpi.hint}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {/* Column make-up */}
            <Panel
              icon={Columns3}
              title="Column make-up"
              description="How the dataset is composed, by data type."
            >
              <div className="flex flex-wrap items-center gap-6">
                <div className="relative shrink-0" aria-hidden="true">
                  <div
                    className="h-28 w-28 rounded-full"
                    style={{ background: donutGradient }}
                  />
                  <div className="absolute inset-[14px] flex flex-col items-center justify-center rounded-full bg-surface-1">
                    <span className="text-xl font-bold text-ink">
                      {overview.columns}
                    </span>
                    <span className="text-[10px] uppercase tracking-wide text-faint">
                      columns
                    </span>
                  </div>
                </div>

                <ul className="min-w-[140px] flex-1 space-y-2 text-sm">
                  {[
                    {
                      label: "Numeric",
                      count: overview.numericCount,
                      color: "#22d3ee",
                    },
                    {
                      label: "Categorical",
                      count: overview.categoricalCount,
                      color: "#818cf8",
                    },
                    {
                      label: "Other / mixed",
                      count: overview.otherCount,
                      color: "#475569",
                    },
                  ].map((item) => (
                    <li
                      key={item.label}
                      className="flex items-center justify-between gap-3"
                    >
                      <span className="flex items-center gap-2 text-muted">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ background: item.color }}
                          aria-hidden="true"
                        />
                        {item.label}
                      </span>
                      <span className="font-semibold text-ink">
                        {item.count}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </Panel>

            {/* Data quality */}
            <Panel
              icon={CheckCircle2}
              title="Data quality"
              description={
                overview.missing === 0
                  ? "Every cell is populated."
                  : "Columns with the most missing values."
              }
              actions={
                <span
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                    overview.completeness >= 99
                      ? "bg-emerald-500/10 text-emerald-300"
                      : overview.completeness >= 90
                        ? "bg-amber-500/10 text-amber-300"
                        : "bg-red-500/10 text-red-300"
                  }`}
                >
                  {overview.completeness.toFixed(1)}% complete
                </span>
              }
            >
              {missingColumns.length === 0 ? (
                <div className="flex items-center gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-6">
                  <CheckCircle2
                    size={22}
                    className="shrink-0 text-emerald-400"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-medium text-ink">
                      No missing values found
                    </p>
                    <p className="text-xs text-faint">
                      This dataset is ready for charting and questions.
                    </p>
                  </div>
                </div>
              ) : (
                <ul className="space-y-3">
                  {missingColumns.map((column) => (
                    <li key={column.column}>
                      <div className="mb-1 flex items-baseline justify-between gap-3">
                        <span className="truncate text-xs font-medium text-muted">
                          {column.column}
                        </span>
                        <span className="shrink-0 text-[11px] text-faint">
                          {column.missingCount} ·{" "}
                          {column.missingPercentage.toFixed(1)}%
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.max(
                              4,
                              Math.min(100, column.missingPercentage)
                            )}%`,
                            background:
                              column.missingPercentage > 25
                                ? "#f87171"
                                : column.missingPercentage > 10
                                  ? "#fbbf24"
                                  : "var(--module)",
                          }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>

          {/* Numeric profile */}
          {Object.keys(statistics).length > 0 && (
            <Panel
              icon={Sigma}
              title="Numeric profile"
              description="Distribution landmarks for one numeric column at a time."
            >
              <div className="mb-5 flex flex-wrap gap-1.5">
                {statisticColumns.map((name) => {
                  const active =
                    (activeStat?.name || statisticColumns[0]) === name;

                  return (
                    <button
                      key={name}
                      type="button"
                      onClick={() => setStatColumn(name)}
                      aria-pressed={active}
                      className={`max-w-[220px] truncate rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? "module-chip"
                          : "border-line bg-surface-2/50 text-muted hover:border-[var(--module-ring)] hover:text-ink"
                      }`}
                    >
                      {name}
                    </button>
                  );
                })}
              </div>

              {activeStat && (
                <>
                  <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
                    {[
                      { label: "Mean", value: activeStat.mean },
                      { label: "Median", value: activeStat.median },
                      { label: "Minimum", value: activeStat.min },
                      { label: "Maximum", value: activeStat.max },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className="rounded-xl border border-line bg-bg-deep/40 px-3.5 py-3"
                      >
                        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-faint">
                          {item.label}
                        </p>
                        <p className="mt-1 truncate text-lg font-bold text-ink">
                          {formatNumber(item.value)}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Range bar */}
                  <div className="mt-6">
                    <div className="mb-2 flex items-center justify-between text-[11px] text-faint">
                      <span>{formatNumber(activeStat.min)}</span>
                      <span>range</span>
                      <span>{formatNumber(activeStat.max)}</span>
                    </div>

                    <div className="relative h-3 rounded-full bg-surface-2">
                      <div
                        className="absolute inset-y-0 rounded-full"
                        style={{
                          left: `${Math.min(
                            activeStat.meanPosition,
                            activeStat.medianPosition
                          )}%`,
                          right: `${
                            100 -
                            Math.max(
                              activeStat.meanPosition,
                              activeStat.medianPosition
                            )
                          }%`,
                          background: "var(--module-soft-hover)",
                        }}
                        aria-hidden="true"
                      />

                      <span
                        className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-bg bg-[var(--module)]"
                        style={{ left: `${activeStat.medianPosition}%` }}
                        title={`Median ${formatNumber(activeStat.median)}`}
                      />

                      <span
                        className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-bg bg-white"
                        style={{ left: `${activeStat.meanPosition}%` }}
                        title={`Mean ${formatNumber(activeStat.mean)}`}
                      />
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-4 text-[11px] text-faint">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-white" />
                        Mean
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-[var(--module)]" />
                        Median
                      </span>
                      <span className="ml-auto">
                        Std dev {formatNumber(activeStat.values.std)}
                      </span>
                    </div>
                  </div>
                </>
              )}
            </Panel>
          )}

          {/* Categories + correlation */}
          <div className="grid gap-4 lg:grid-cols-2">
            {activeCategory && (
              <Panel
                icon={ChartBar}
                title="Top categories"
                description={`${activeCategory.data.uniqueValues ?? 0} distinct values · ${activeCategory.name}`}
              >
                <div className="mb-4 flex flex-wrap gap-1.5">
                  {categoricalColumns.slice(0, 8).map((name) => {
                    const active = activeCategory.name === name;

                    return (
                      <button
                        key={name}
                        type="button"
                        onClick={() => setCategoryColumn(name)}
                        aria-pressed={active}
                        className={`max-w-[180px] truncate rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                          active
                            ? "module-chip"
                            : "border-line bg-surface-2/50 text-faint hover:border-[var(--module-ring)] hover:text-ink"
                        }`}
                      >
                        {name}
                      </button>
                    );
                  })}
                </div>

                <ul className="space-y-3">
                  {(activeCategory.data.topValues || [])
                    .slice(0, 6)
                    .map((item, index) => {
                      const share =
                        activeCategory.totals > 0
                          ? (item.count / activeCategory.totals) * 100
                          : 0;

                      return (
                        <li key={`${item.value}-${index}`}>
                          <div className="mb-1 flex items-baseline justify-between gap-3">
                            <span className="truncate text-xs font-medium text-muted">
                              {item.value || "(empty)"}
                            </span>
                            <span className="shrink-0 text-[11px] text-faint">
                              {item.count} · {share.toFixed(1)}%
                            </span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-surface-2">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${Math.max(
                                  3,
                                  (item.count / activeCategory.maxCount) * 100
                                )}%`,
                                background:
                                  MODULE_PALETTE[index % MODULE_PALETTE.length],
                              }}
                            />
                          </div>
                        </li>
                      );
                    })}
                </ul>
              </Panel>
            )}

            {correlationColumns.length >= 2 && (
              <Panel
                icon={ChartScatter}
                title="Correlation matrix"
                description="How numeric columns move together, from −1 to +1."
              >
                <div className="overflow-x-auto">
                  <table className="w-full border-separate border-spacing-1 text-[10px]">
                    <thead>
                      <tr>
                        <th className="w-16" />
                        {correlationColumns.map((column) => (
                          <th
                            key={column}
                            className="max-w-[80px] truncate px-1 py-1 text-center font-medium text-faint"
                            title={column}
                          >
                            {column}
                          </th>
                        ))}
                      </tr>
                    </thead>

                    <tbody>
                      {correlationColumns.map((row) => (
                        <tr key={row}>
                          <th
                            className="max-w-[80px] truncate pr-1 text-right font-medium text-faint"
                            title={row}
                          >
                            {row}
                          </th>

                          {correlationColumns.map((column) => {
                            const value = Number(
                              correlationMatrix[row]?.[column]
                            );

                            const magnitude = Number.isFinite(value)
                              ? Math.min(1, Math.abs(value))
                              : 0;

                            const positive = !Number.isFinite(value) || value >= 0;

                            return (
                              <td key={column}>
                                <div
                                  className="flex h-8 min-w-[42px] items-center justify-center rounded-md font-semibold"
                                  style={{
                                    background: positive
                                      ? `rgb(34 211 238 / ${
                                          0.08 + magnitude * 0.5
                                        })`
                                      : `rgb(244 63 94 / ${
                                          0.08 + magnitude * 0.5
                                        })`,
                                    color: magnitude > 0.45 ? "#04121a" : "#cbd5e1",
                                  }}
                                  title={`${row} ↔ ${column}: ${
                                    Number.isFinite(value)
                                      ? value.toFixed(2)
                                      : "—"
                                  }`}
                                >
                                  {Number.isFinite(value)
                                    ? value.toFixed(1)
                                    : "—"}
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-4 flex items-center gap-3 text-[11px] text-faint">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-4 rounded bg-rose-500/60" /> −1
                  </span>
                  <span className="h-1.5 flex-1 rounded-full bg-gradient-to-r from-rose-500/50 via-surface-2 to-cyan-400/60" />
                  <span className="inline-flex items-center gap-1.5">
                    +1 <span className="h-2.5 w-4 rounded bg-cyan-400/60" />
                  </span>
                </div>
              </Panel>
            )}
          </div>

          {/* Chart builder */}
          <Panel
            icon={BarChart3}
            title="Chart builder"
            description="Aggregate the full dataset, not just the preview rows."
            actions={
              chartGenerated && (
                <span className="rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-faint">
                  {rowsAnalyzed} rows analyzed
                </span>
              )
            }
          >
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <div>
                <p className="mb-1.5 text-xs font-medium text-muted">
                  Chart type
                </p>

                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Chart type">
                  {CHART_TYPES.map((type) => {
                    const Icon = type.icon;
                    const active = chartType === type.value;

                    return (
                      <button
                        key={type.value}
                        type="button"
                        onClick={() => {
                          setChartType(type.value);
                          setChartGenerated(false);
                        }}
                        aria-pressed={active}
                        title={type.label}
                        className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
                          active
                            ? "module-chip"
                            : "border-line bg-surface-2/50 text-faint hover:border-[var(--module-ring)] hover:text-ink"
                        }`}
                      >
                        <Icon size={16} aria-hidden="true" />
                        <span className="sr-only">{type.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="da-x-axis"
                  className="mb-1.5 block text-xs font-medium text-muted"
                >
                  X axis
                </label>

                <select
                  id="da-x-axis"
                  value={xColumn}
                  onChange={(event) => {
                    setXColumn(event.target.value);
                    setChartGenerated(false);
                  }}
                  className={fieldClass}
                >
                  <option value="">Select column</option>

                  {allColumns.map((column) => (
                    <option key={column.name} value={column.name}>
                      {column.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="da-y-axis"
                  className="mb-1.5 block text-xs font-medium text-muted"
                >
                  Y axis / value
                </label>

                <select
                  id="da-y-axis"
                  value={yColumn}
                  disabled={aggregation === "count"}
                  onChange={(event) => {
                    setYColumn(event.target.value);
                    setChartGenerated(false);
                  }}
                  className={fieldClass}
                >
                  <option value="">
                    {aggregation === "count"
                      ? "Not required for count"
                      : "Select numeric column"}
                  </option>

                  {numericColumns.map((column) => (
                    <option key={column.name} value={column.name}>
                      {column.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="da-aggregation"
                  className="mb-1.5 block text-xs font-medium text-muted"
                >
                  Aggregation
                </label>

                <select
                  id="da-aggregation"
                  value={aggregation}
                  onChange={(event) => {
                    setAggregation(event.target.value);
                    setChartGenerated(false);
                  }}
                  className={fieldClass}
                >
                  <option value="sum">Sum</option>
                  <option value="average">Average</option>
                  <option value="count">Count</option>
                  <option value="min">Minimum</option>
                  <option value="max">Maximum</option>
                </select>
              </div>
            </div>

            <Button
              plain
              variant="module"
              fullWidth
              size="md"
              type="button"
              onClick={handleGenerateChart}
              disabled={chartLoading}
              loading={chartLoading}
              className="mt-4"
              leftIcon={<BarChart3 size={17} />}
            >
              {chartLoading ? "Generating visualization…" : "Generate visualization"}
            </Button>

            {chartGenerated && chartData.length > 0 && (
              <div className="mt-5 rounded-xl border border-line bg-bg-deep/40 p-4 sm:p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-ink sm:text-base">
                    {getChartTitle()}
                  </h3>

                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    <span className="module-chip rounded-full px-2.5 py-1 font-medium uppercase">
                      {chartType}
                    </span>
                    <span className="rounded-full bg-surface-2 px-2.5 py-1 font-medium uppercase text-faint">
                      {aggregation}
                    </span>
                  </div>
                </div>

                <div className="h-[380px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    {chartType === "bar" ? (
                      <BarChart
                        data={chartData}
                        margin={{ top: 10, right: 16, left: 0, bottom: 20 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="var(--color-line)"
                          vertical={false}
                        />
                        <XAxis dataKey="name" {...AXIS_PROPS} />
                        <YAxis {...AXIS_PROPS} />
                        <Tooltip
                          contentStyle={TOOLTIP_STYLE}
                          cursor={{ fill: "var(--module-soft)" }}
                        />
                        <Legend wrapperStyle={{ fontSize: 12 }} />
                        <Bar
                          dataKey="value"
                          name={chartValueLabel(aggregation, yColumn)}
                          fill="var(--module)"
                          radius={[6, 6, 0, 0]}
                          maxBarSize={64}
                        />
                      </BarChart>
                    ) : chartType === "line" ? (
                      <LineChart
                        data={chartData}
                        margin={{ top: 10, right: 16, left: 0, bottom: 20 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="var(--color-line)"
                          vertical={false}
                        />
                        <XAxis dataKey="name" {...AXIS_PROPS} />
                        <YAxis {...AXIS_PROPS} />
                        <Tooltip contentStyle={TOOLTIP_STYLE} />
                        <Legend wrapperStyle={{ fontSize: 12 }} />
                        <Line
                          type="monotone"
                          dataKey="value"
                          name={chartValueLabel(aggregation, yColumn)}
                          stroke="var(--module)"
                          strokeWidth={2.5}
                          dot={{ r: 3, fill: "var(--module)" }}
                          activeDot={{ r: 6 }}
                        />
                      </LineChart>
                    ) : chartType === "area" ? (
                      <AreaChart
                        data={chartData}
                        margin={{ top: 10, right: 16, left: 0, bottom: 20 }}
                      >
                        <defs>
                          <linearGradient id="da-area" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.5} />
                            <stop offset="100%" stopColor="#818cf8" stopOpacity={0.05} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="var(--color-line)"
                          vertical={false}
                        />
                        <XAxis dataKey="name" {...AXIS_PROPS} />
                        <YAxis {...AXIS_PROPS} />
                        <Tooltip contentStyle={TOOLTIP_STYLE} />
                        <Legend wrapperStyle={{ fontSize: 12 }} />
                        <Area
                          type="monotone"
                          dataKey="value"
                          name={chartValueLabel(aggregation, yColumn)}
                          stroke="#22d3ee"
                          fill="url(#da-area)"
                          strokeWidth={2}
                        />
                      </AreaChart>
                    ) : chartType === "pie" ? (
                      <PieChart>
                        <Tooltip contentStyle={TOOLTIP_STYLE} />
                        <Legend wrapperStyle={{ fontSize: 12 }} />
                        <Pie
                          data={chartData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={62}
                          outerRadius={126}
                          paddingAngle={2}
                          stroke="var(--color-bg)"
                          strokeWidth={2}
                        >
                          {chartData.map((entry, index) => (
                            <Cell
                              key={`pie-${index}`}
                              fill={MODULE_PALETTE[index % MODULE_PALETTE.length]}
                            />
                          ))}
                        </Pie>
                      </PieChart>
                    ) : (
                      <ScatterChart
                        margin={{ top: 10, right: 16, left: 0, bottom: 20 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="var(--color-line)"
                        />
                        <XAxis
                          dataKey="name"
                          name={xColumn}
                          {...AXIS_PROPS}
                        />
                        <YAxis
                          dataKey="value"
                          name={chartValueLabel(aggregation, yColumn)}
                          {...AXIS_PROPS}
                        />
                        <Tooltip
                          cursor={{ strokeDasharray: "3 3" }}
                          contentStyle={TOOLTIP_STYLE}
                        />
                        <Legend wrapperStyle={{ fontSize: 12 }} />
                        <Scatter
                          name={getChartTitle()}
                          data={chartData}
                          fill="#818cf8"
                        />
                      </ScatterChart>
                    )}
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </Panel>

          {/* Preview + dataset meta */}
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,0.45fr)]">
            {analysisData.preview?.length > 0 && (
              <Panel
                icon={Rows3}
                title="Dataset preview"
                description={`First ${analysisData.preview.length} of ${
                  analysisData.summary?.rows ?? 0
                } rows.`}
                padded={false}
              >
                <div className="overflow-x-auto border-t border-line">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-bg-deep/60 text-faint">
                      <tr>
                        {Object.keys(analysisData.preview[0]).map((column) => (
                          <th
                            key={column}
                            className="whitespace-nowrap px-3.5 py-2.5 font-medium"
                          >
                            {column}
                          </th>
                        ))}
                      </tr>
                    </thead>

                    <tbody>
                      {analysisData.preview.map((row, rowIndex) => (
                        <tr
                          key={rowIndex}
                          className="border-t border-line/70 text-muted transition-colors hover:bg-surface-2/40"
                        >
                          {Object.values(row).map((value, index) => (
                            <td
                              key={index}
                              className="max-w-[220px] truncate whitespace-nowrap px-3.5 py-2.5"
                              title={String(value ?? "")}
                            >
                              {String(value ?? "")}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Panel>
            )}

            <Panel icon={Database} title="Dataset">
              <dl className="space-y-3 text-sm">
                <div>
                  <dt className="text-[10px] font-semibold uppercase tracking-[0.16em] text-faint">
                    File
                  </dt>
                  <dd className="mt-0.5 break-words text-ink">
                    {analysisData.dataset?.originalName}
                  </dd>
                </div>

                <div>
                  <dt className="text-[10px] font-semibold uppercase tracking-[0.16em] text-faint">
                    Type
                  </dt>
                  <dd className="mt-0.5 uppercase text-muted">
                    {analysisData.dataset?.extension?.replace(".", "")}
                  </dd>
                </div>

                <div>
                  <dt className="text-[10px] font-semibold uppercase tracking-[0.16em] text-faint">
                    Dataset ID
                  </dt>
                  <dd className="mt-1 flex items-center gap-1.5">
                    <code className="min-w-0 flex-1 truncate rounded-md bg-surface-2 px-2 py-1 font-mono text-[11px] text-[var(--module-text)]">
                      {analysisData.dataset?.id}
                    </code>
                    <button
                      type="button"
                      onClick={copyDatasetId}
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-faint transition-colors hover:bg-surface-2 hover:text-ink"
                      aria-label="Copy dataset ID"
                      title="Copy dataset ID"
                    >
                      <Copy size={13} />
                    </button>
                  </dd>
                </div>
              </dl>

              <p className="mt-4 rounded-lg border border-line bg-bg-deep/40 px-3 py-2.5 text-[11px] leading-5 text-faint">
                Charts and questions use the full dataset stored on the analysis
                service — not the preview sample.
              </p>
            </Panel>
          </div>

          {/* Ask your data */}
          <Panel
            icon={Sparkles}
            title="Ask your data"
            description="Plain-language questions answered from this dataset."
            actions={
              chatHistory.length > 0 && (
                <Button
                  plain
                  variant="dangerGhost"
                  size="sm"
                  type="button"
                  onClick={handleClearChat}
                  disabled={askLoading}
                  leftIcon={<Trash2 size={15} />}
                >
                  Clear chat
                </Button>
              )
            }
          >
            <div className="mb-4 flex flex-wrap gap-1.5">
              {exampleQuestions.map((example) => (
                <button
                  key={example}
                  type="button"
                  disabled={askLoading}
                  onClick={() => handleAskData(example)}
                  className="max-w-full truncate rounded-full border border-line bg-surface-2/50 px-2.5 py-1 text-[11px] text-muted transition-colors hover:border-[var(--module-ring)] hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {example}
                </button>
              ))}
            </div>

            {chatHistory.length > 0 && (
              <ol className="mb-4 max-h-[460px] space-y-4 overflow-y-auto rounded-xl border border-line bg-bg-deep/40 p-3.5">
                {chatHistory.map((message) => (
                  <li key={message.id} className="space-y-2.5">
                    <div className="flex justify-end">
                      <div className="max-w-[85%] rounded-xl rounded-tr-sm bg-[var(--module-soft)] px-3.5 py-2.5">
                        <p className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-faint">
                          <User size={11} aria-hidden="true" /> You
                        </p>
                        <p className="text-sm leading-6 text-ink">
                          {message.question}
                        </p>
                      </div>
                    </div>

                    <div className="flex justify-start">
                      <div className="max-w-[88%] rounded-xl rounded-tl-sm border border-line bg-surface-1 px-3.5 py-2.5">
                        <p className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--module-text)]">
                          <Bot size={12} aria-hidden="true" /> Analyst
                        </p>
                        <p className="whitespace-pre-wrap text-sm leading-6 text-ink">
                          {message.answer}
                        </p>

                        {message.type && (
                          <span className="mt-2 inline-block rounded-full bg-surface-2 px-2 py-0.5 text-[10px] uppercase tracking-wide text-faint">
                            {message.type}
                          </span>
                        )}
                      </div>
                    </div>
                  </li>
                ))}

                {askLoading && (
                  <li className="flex justify-start">
                    <div className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface-1 px-3.5 py-2.5 text-xs text-muted">
                      <Loader2
                        size={15}
                        className="animate-spin text-[var(--module)]"
                        aria-hidden="true"
                      />
                      Analyzing your dataset…
                    </div>
                  </li>
                )}
              </ol>
            )}

            {askError && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300"
              >
                <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>{askError}</span>
              </div>
            )}

            <label htmlFor="da-question" className="sr-only">
              Ask a question about the dataset
            </label>

            <div className="flex items-end gap-2">
              <textarea
                id="da-question"
                value={question}
                onChange={(event) => {
                  setQuestion(event.target.value);

                  if (askError) setAskError("");
                }}
                onKeyDown={handleQuestionKeyDown}
                disabled={askLoading}
                rows={2}
                placeholder="e.g. What is the average Monthly_Sales?"
                className={`min-h-[52px] flex-1 resize-none disabled:opacity-60 ${fieldAreaClass}`}
              />

              <Button
                plain
                variant="module"
                size="iconLg"
                type="button"
                onClick={() => handleAskData()}
                disabled={askLoading || !question.trim()}
                aria-label="Ask the dataset"
                title="Ask"
              >
                {askLoading ? (
                  <Loader2 size={19} className="animate-spin" aria-hidden="true" />
                ) : (
                  <Send size={19} aria-hidden="true" />
                )}
              </Button>
            </div>

            <p className="mt-2 text-[11px] text-faint">
              Press Enter to ask · Shift + Enter for a new line · answers follow
              your language choice
            </p>
          </Panel>
        </>
      )}
    </ModuleShell>
  );
}
