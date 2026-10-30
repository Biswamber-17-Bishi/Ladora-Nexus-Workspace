import { useRef, useState } from "react";

import {
  Upload,
  FileSpreadsheet,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
  BarChart3,
  Sparkles,
  Send,
  Bot,
  User,
  Trash2,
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
import { fieldClass, fieldAreaClass } from "../../styles/fieldClasses";

// FastAPI data-analyzer service base URL. Defaults to the local service;
// override with VITE_DATA_ANALYZER_URL at build time for other environments.
const ANALYZER_API =
  import.meta.env.VITE_DATA_ANALYZER_URL || "http://127.0.0.1:8000";

export default function DataAnalyzer() {
  // ==========================================
  // Dataset States
  // ==========================================

  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [analysisData, setAnalysisData] = useState(null);
  const [error, setError] = useState("");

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

  const fileInputRef = useRef(null);

  // ==========================================
  // Choose File
  // ==========================================

  const handleChooseFile = () => {
    fileInputRef.current?.click();
  };

  // ==========================================
  // File Selected
  // ==========================================

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const extension = file.name
      .split(".")
      .pop()
      ?.toLowerCase();

    const allowedExtensions = [
      "csv",
      "xlsx",
      "xls",
    ];

    if (!allowedExtensions.includes(extension)) {
      setError(
        "Unsupported file type. Please select CSV, XLSX or XLS."
      );

      event.target.value = "";
      return;
    }

    setSelectedFile(file);

    // Reset old dataset
    setAnalysisData(null);

    // Reset visualization
    setChartData([]);
    setChartGenerated(false);
    setChartLoading(false);

    setXColumn("");
    setYColumn("");
    setAggregation("sum");

    setRowsAnalyzed(0);

    // Reset Ask Your Data
    setQuestion("");
    setChatHistory([]);
    setAskError("");
    setAskLoading(false);

    setError("");
  };

  // ==========================================
  // Remove File
  // ==========================================

  const handleRemoveFile = () => {
    setSelectedFile(null);
    setAnalysisData(null);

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

      setChartData([]);
      setChartGenerated(false);
      setRowsAnalyzed(0);

      setQuestion("");
      setChatHistory([]);
      setAskError("");

      const formData = new FormData();

      formData.append(
        "file",
        selectedFile
      );

      const response = await fetch(
        `${ANALYZER_API}/api/data/upload`,
        {
          method: "POST",
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail ||
            "Failed to analyze dataset."
        );
      }

      setAnalysisData(data);

      console.log(
        "Dataset analysis:",
        data
      );
    } catch (err) {
      console.error(
        "Data Analyzer Error:",
        err
      );

      setError(
        err.message ||
          "Unable to connect to Data Analyzer."
      );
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
      setError(
        "Dataset ID is missing. Please analyze the dataset again."
      );
      return;
    }

    if (!xColumn) {
      setError(
        "Please select an X-axis column."
      );
      return;
    }

    if (
      aggregation !== "count" &&
      !yColumn
    ) {
      setError(
        "Please select a Y-axis/value column."
      );
      return;
    }

    try {
      setChartLoading(true);
      setChartGenerated(false);
      setError("");

      const response = await fetch(
        `${ANALYZER_API}/api/data/visualize`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            datasetId:
              analysisData.dataset.id,

            xColumn,

            yColumn:
              aggregation === "count"
                ? null
                : yColumn,

            aggregation,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail ||
            "Failed to generate visualization."
        );
      }

      if (
        !data.data ||
        !Array.isArray(data.data) ||
        data.data.length === 0
      ) {
        throw new Error(
          "No visualization data was generated."
        );
      }

      setChartData(
        data.data
      );

      setRowsAnalyzed(
        data.totalRowsAnalyzed || 0
      );

      setChartGenerated(true);

      console.log(
        "Visualization:",
        data
      );
    } catch (err) {
      console.error(
        "Visualization Error:",
        err
      );

      setChartData([]);
      setChartGenerated(false);

      setError(
        err.message ||
          "Failed to generate visualization."
      );
    } finally {
      setChartLoading(false);
    }
  };

  // ==========================================
  // Ask Dataset
  // ==========================================

  const handleAskData = async (
    customQuestion = null
  ) => {
    const finalQuestion =
      typeof customQuestion === "string"
        ? customQuestion.trim()
        : question.trim();

    if (!analysisData?.dataset?.id) {
      setAskError(
        "Please analyze a dataset before asking questions."
      );
      return;
    }

    if (!finalQuestion) {
      setAskError(
        "Please enter a question about your dataset."
      );
      return;
    }

    if (askLoading) {
      return;
    }

    try {
      setAskLoading(true);
      setAskError("");

      const response = await fetch(
        `${ANALYZER_API}/api/data/ask`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            datasetId:
              analysisData.dataset.id,

            question:
              finalQuestion,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail ||
            "Failed to ask the dataset."
        );
      }

      const answer =
        data?.result?.answer ||
        "I could not generate an answer.";

      const newMessage = {
        id:
          typeof crypto !== "undefined" &&
          crypto.randomUUID
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random()}`,

        question:
          finalQuestion,

        answer,

        type:
          data?.result?.type ||
          "answer",

        result:
          data?.result ||
          null,
      };

      setChatHistory(
        (previousHistory) => [
          ...previousHistory,
          newMessage,
        ]
      );

      setQuestion("");

      console.log(
        "Ask Data Response:",
        data
      );
    } catch (err) {
      console.error(
        "Ask Data Error:",
        err
      );

      setAskError(
        err.message ||
          "Unable to ask the dataset."
      );
    } finally {
      setAskLoading(false);
    }
  };

  // ==========================================
  // Enter Key
  // ==========================================

  const handleQuestionKeyDown = (
    event
  ) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey
    ) {
      event.preventDefault();

      handleAskData();
    }
  };

  // ==========================================
  // Clear Chat
  // ==========================================

  const handleClearChat = () => {
    setChatHistory([]);
    setQuestion("");
    setAskError("");
  };

  // ==========================================
  // Get Columns
  // ==========================================

  const allColumns =
    analysisData?.summary?.columnInfo ||
    [];

  // ==========================================
  // Numeric Columns
  // ==========================================

  const numericColumns =
    allColumns.filter((column) => {
      const type = String(
        column.type || ""
      ).toLowerCase();

      return (
        type.includes("int") ||
        type.includes("float") ||
        type.includes("number") ||
        type.includes("double") ||
        type.includes("decimal")
      );
    });

  // ==========================================
  // Example Questions
  // ==========================================

  const firstNumericColumn =
    numericColumns?.[0]?.name;

  const firstColumn =
    allColumns?.[0]?.name;

  const exampleQuestions = [
    "How many rows are there?",

    firstNumericColumn
      ? `What is the average ${firstNumericColumn}?`
      : null,

    firstNumericColumn
      ? `What is the highest ${firstNumericColumn}?`
      : null,

    firstNumericColumn
      ? `What is the lowest ${firstNumericColumn}?`
      : null,

    firstNumericColumn
      ? `What is the total ${firstNumericColumn}?`
      : null,

    firstColumn
      ? `What are the unique ${firstColumn}?`
      : null,
  ].filter(Boolean);

  // ==========================================
  // Pie Chart Colors
  // ==========================================

  const pieColors = [
    "#3b82f6",
    "#8b5cf6",
    "#06b6d4",
    "#10b981",
    "#f59e0b",
    "#ef4444",
    "#ec4899",
    "#6366f1",
  ];

  // ==========================================
  // Chart Title
  // ==========================================

  const getChartTitle = () => {
    if (aggregation === "count") {
      return `Count by ${xColumn}`;
    }

    const aggregationLabel = {
      sum: "Total",
      average: "Average",
      min: "Minimum",
      max: "Maximum",
    };

    return `${
      aggregationLabel[aggregation] ||
      aggregation
    } ${yColumn} by ${xColumn}`;
  };

  // ==========================================
  // JSX
  // ==========================================

  return (
    <div className="space-y-6">
      {/* ======================================
          Header
      ====================================== */}

      <div>
        <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          AI Data Analyzer
        </h1>

        <p className="mt-2 text-muted">
          Upload CSV or Excel files, analyze your data,
          create visualizations, and ask questions about
          your dataset.
        </p>
      </div>

      {/* ======================================
          Upload Dataset
      ====================================== */}

      <div className="rounded-2xl border border-line bg-surface-1 p-6">
        <h2 className="text-xl font-semibold text-ink">
          Upload Dataset
        </h2>

        <p className="mt-2 text-sm text-muted">
          Supported formats: CSV, XLSX and XLS
        </p>

        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,.xlsx,.xls"
          onChange={handleFileChange}
          className="hidden"
        />

        {!selectedFile ? (
          <div className="mt-6 rounded-xl border-2 border-dashed border-line p-10 text-center">
            <Upload
              size={42}
              className="mx-auto text-faint"
            />

            <p className="mt-4 text-muted">
              Choose a CSV or Excel dataset
            </p>

            <Button
              plain
              size="sm"
              type="button"
              onClick={handleChooseFile}
            >
              Choose File
            </Button>
          </div>
        ) : (
          <div className="mt-6 rounded-xl border border-line bg-bg-deep p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="rounded-xl bg-emerald-500/10 p-3">
                  <FileSpreadsheet
                    size={28}
                    className="text-emerald-400"
                  />
                </div>

                <div>
                  <p className="font-medium text-ink">
                    {selectedFile.name}
                  </p>

                  <p className="text-sm text-muted">
                    {(selectedFile.size / 1024).toFixed(2)} KB
                  </p>
                </div>
              </div>

              <Button
                plain
                variant="dangerGhost"
                size="icon"
                type="button"
                onClick={handleRemoveFile}
                disabled={loading}
                aria-label="Remove file"
                leftIcon={<X size={20} />}
              />
            </div>

            <Button
              plain
              fullWidth
              size="md"
              type="button"
              onClick={handleAnalyze}
              disabled={loading}
              className="mt-5"
            >
              {loading ? (
                <>
                  <Loader2
                    size={20}
                    className="animate-spin"
                  />

                  Analyzing Dataset...
                </>
              ) : (
                "Analyze Dataset"
              )}
            </Button>
          </div>
        )}
      </div>

      {/* ======================================
          Error
      ====================================== */}

      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-300">
          <AlertCircle size={20} />

          <span>
            {error}
          </span>
        </div>
      )}

      {/* ======================================
          Analysis Results
      ====================================== */}

      {analysisData && (
        <div className="space-y-6">
          {/* Success */}

          <div className="flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-emerald-300">
            <CheckCircle2 size={20} />

            {analysisData.message}
          </div>

          {/* ==================================
              Dataset Summary
          ================================== */}

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-line bg-surface-1 p-5">
              <p className="text-sm text-muted">
                Rows
              </p>

              <p className="mt-2 text-3xl font-bold text-ink">
                {analysisData.summary?.rows ?? 0}
              </p>
            </div>

            <div className="rounded-xl border border-line bg-surface-1 p-5">
              <p className="text-sm text-muted">
                Columns
              </p>

              <p className="mt-2 text-3xl font-bold text-ink">
                {analysisData.summary?.columns ?? 0}
              </p>
            </div>
          </div>

          {/* ==================================
              Dataset ID
          ================================== */}

          <div className="rounded-xl border border-line bg-surface-1 p-5">
            <p className="text-sm text-muted">
              Dataset ID
            </p>

            <p className="mt-2 break-all font-mono text-sm text-cyan">
              {analysisData.dataset?.id}
            </p>
          </div>

          {/* ==================================
              Dataset Preview
          ================================== */}

          {analysisData.preview?.length > 0 && (
            <div className="overflow-hidden rounded-xl border border-line bg-surface-1">
              <div className="border-b border-line p-5">
                <h2 className="text-xl font-semibold text-ink">
                  Dataset Preview
                </h2>

                <p className="mt-1 text-sm text-muted">
                  Showing the first{" "}
                  {analysisData.preview.length} rows from{" "}
                  {analysisData.summary?.rows ?? 0} total rows.
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-bg-deep text-muted">
                    <tr>
                      {Object.keys(
                        analysisData.preview[0]
                      ).map((column) => (
                        <th
                          key={column}
                          className="whitespace-nowrap px-4 py-3"
                        >
                          {column}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody>
                    {analysisData.preview.map(
                      (row, rowIndex) => (
                        <tr
                          key={rowIndex}
                          className="border-t border-line transition hover:bg-surface-2/40"
                        >
                          {Object.values(row).map(
                            (value, index) => (
                              <td
                                key={index}
                                className="whitespace-nowrap px-4 py-3 text-muted"
                              >
                                {String(value ?? "")}
                              </td>
                            )
                          )}
                        </tr>
                      )
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ==================================
              DATA VISUALIZATION
          ================================== */}

          <div className="rounded-2xl border border-line bg-surface-1 p-6">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-violet-500/10 p-3">
                <BarChart3
                  size={26}
                  className="text-violet-400"
                />
              </div>

              <div>
                <h2 className="text-2xl font-bold text-ink">
                  Data Visualization
                </h2>

                <p className="mt-1 text-sm text-muted">
                  Create charts using your complete dataset.
                </p>
              </div>
            </div>

            {/* Controls */}

            <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {/* Chart Type */}

              <div>
                <label className="mb-2 block text-sm font-medium text-muted">
                  Chart Type
                </label>

                <select
                  value={chartType}
                  onChange={(event) => {
                    setChartType(
                      event.target.value
                    );

                    setChartGenerated(false);
                  }}
                  className={fieldClass}
                >
                  <option value="bar">
                    Bar Chart
                  </option>

                  <option value="line">
                    Line Chart
                  </option>

                  <option value="area">
                    Area Chart
                  </option>

                  <option value="pie">
                    Pie Chart
                  </option>

                  <option value="scatter">
                    Scatter Plot
                  </option>
                </select>
              </div>

              {/* X Axis */}

              <div>
                <label className="mb-2 block text-sm font-medium text-muted">
                  X Axis
                </label>

                <select
                  value={xColumn}
                  onChange={(event) => {
                    setXColumn(
                      event.target.value
                    );

                    setChartGenerated(false);
                  }}
                  className={fieldClass}
                >
                  <option value="">
                    Select column
                  </option>

                  {allColumns.map(
                    (column) => (
                      <option
                        key={column.name}
                        value={column.name}
                      >
                        {column.name}
                      </option>
                    )
                  )}
                </select>
              </div>

              {/* Y Axis */}

              <div>
                <label className="mb-2 block text-sm font-medium text-muted">
                  Y Axis / Value
                </label>

                <select
                  value={yColumn}
                  disabled={
                    aggregation === "count"
                  }
                  onChange={(event) => {
                    setYColumn(
                      event.target.value
                    );

                    setChartGenerated(false);
                  }}
                  className={fieldClass}
                >
                  <option value="">
                    {aggregation === "count"
                      ? "Not required for Count"
                      : "Select numeric column"}
                  </option>

                  {numericColumns.map(
                    (column) => (
                      <option
                        key={column.name}
                        value={column.name}
                      >
                        {column.name}
                      </option>
                    )
                  )}
                </select>
              </div>

              {/* Aggregation */}

              <div>
                <label className="mb-2 block text-sm font-medium text-muted">
                  Aggregation
                </label>

                <select
                  value={aggregation}
                  onChange={(event) => {
                    setAggregation(
                      event.target.value
                    );

                    setChartGenerated(false);
                  }}
                  className={fieldClass}
                >
                  <option value="sum">
                    Sum
                  </option>

                  <option value="average">
                    Average
                  </option>

                  <option value="count">
                    Count
                  </option>

                  <option value="min">
                    Minimum
                  </option>

                  <option value="max">
                    Maximum
                  </option>
                </select>
              </div>
            </div>

            {/* Generate Button */}

            <Button
              plain
              fullWidth
              size="md"
              type="button"
              onClick={handleGenerateChart}
              disabled={chartLoading}
              className="mt-5"
            >
              {chartLoading ? (
                <>
                  <Loader2
                    size={20}
                    className="animate-spin"
                  />

                  Generating Visualization...
                </>
              ) : (
                <>
                  <BarChart3 size={20} />

                  Generate Visualization
                </>
              )}
            </Button>

            {/* Generated Chart */}

            {chartGenerated &&
              chartData.length > 0 && (
                <div className="mt-8 rounded-2xl border border-line bg-bg-deep p-6">
                  <div className="mb-6">
                    <h3 className="text-xl font-semibold text-ink">
                      {getChartTitle()}
                    </h3>

                    <div className="mt-2 flex flex-wrap gap-3 text-sm">
                      <span className="rounded-full bg-violet-500/10 px-3 py-1 text-violet-300">
                        {chartType.toUpperCase()}
                      </span>

                      <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-emerald-300">
                        {aggregation.toUpperCase()}
                      </span>

                      <span className="rounded-full bg-accent/10 px-3 py-1 text-cyan">
                        {rowsAnalyzed} rows analyzed
                      </span>
                    </div>
                  </div>

                  <div className="h-[420px] w-full">
                    <ResponsiveContainer
                      width="100%"
                      height="100%"
                    >
                      {chartType === "bar" ? (
                        <BarChart
                          data={chartData}
                          margin={{
                            top: 10,
                            right: 30,
                            left: 10,
                            bottom: 20,
                          }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="#334155"
                          />

                          <XAxis
                            dataKey="name"
                            stroke="#94a3b8"
                          />

                          <YAxis
                            stroke="#94a3b8"
                          />

                          <Tooltip
                            contentStyle={{
                              backgroundColor:
                                "#020617",
                              border:
                                "1px solid #334155",
                              borderRadius:
                                "12px",
                            }}
                          />

                          <Legend />

                          <Bar
                            dataKey="value"
                            name={
                              aggregation === "count"
                                ? "Count"
                                : yColumn
                            }
                            fill="#7c3aed"
                            radius={[
                              6,
                              6,
                              0,
                              0,
                            ]}
                          />
                        </BarChart>
                      ) : chartType === "line" ? (
                        <LineChart
                          data={chartData}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="#334155"
                          />

                          <XAxis
                            dataKey="name"
                            stroke="#94a3b8"
                          />

                          <YAxis
                            stroke="#94a3b8"
                          />

                          <Tooltip
                            contentStyle={{
                              backgroundColor:
                                "#020617",
                              border:
                                "1px solid #334155",
                              borderRadius:
                                "12px",
                            }}
                          />

                          <Legend />

                          <Line
                            type="monotone"
                            dataKey="value"
                            name={
                              aggregation === "count"
                                ? "Count"
                                : yColumn
                            }
                            stroke="#22d3ee"
                            strokeWidth={3}
                            activeDot={{
                              r: 7,
                            }}
                          />
                        </LineChart>
                      ) : chartType === "area" ? (
                        <AreaChart
                          data={chartData}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="#334155"
                          />

                          <XAxis
                            dataKey="name"
                            stroke="#94a3b8"
                          />

                          <YAxis
                            stroke="#94a3b8"
                          />

                          <Tooltip
                            contentStyle={{
                              backgroundColor:
                                "#020617",
                              border:
                                "1px solid #334155",
                              borderRadius:
                                "12px",
                            }}
                          />

                          <Legend />

                          <Area
                            type="monotone"
                            dataKey="value"
                            name={
                              aggregation === "count"
                                ? "Count"
                                : yColumn
                            }
                            stroke="#8b5cf6"
                            fill="#8b5cf6"
                            fillOpacity={0.35}
                          />
                        </AreaChart>
                      ) : chartType === "pie" ? (
                        <PieChart>
                          <Tooltip
                            contentStyle={{
                              backgroundColor:
                                "#020617",
                              border:
                                "1px solid #334155",
                              borderRadius:
                                "12px",
                            }}
                          />

                          <Legend />

                          <Pie
                            data={chartData}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            outerRadius={140}
                            label
                          >
                            {chartData.map(
                              (_, index) => (
                                <Cell
                                  key={`pie-${index}`}
                                  fill={
                                    pieColors[
                                      index %
                                        pieColors.length
                                    ]
                                  }
                                />
                              )
                            )}
                          </Pie>
                        </PieChart>
                      ) : (
                        <ScatterChart>
                          <CartesianGrid
                            stroke="#334155"
                          />

                          <XAxis
                            dataKey="name"
                            name={xColumn}
                            stroke="#94a3b8"
                          />

                          <YAxis
                            dataKey="value"
                            name={
                              aggregation === "count"
                                ? "Count"
                                : yColumn
                            }
                            stroke="#94a3b8"
                          />

                          <Tooltip
                            cursor={{
                              strokeDasharray:
                                "3 3",
                            }}
                            contentStyle={{
                              backgroundColor:
                                "#020617",
                              border:
                                "1px solid #334155",
                              borderRadius:
                                "12px",
                            }}
                          />

                          <Legend />

                          <Scatter
                            name={getChartTitle()}
                            data={chartData}
                            fill="#8b5cf6"
                          />
                        </ScatterChart>
                      )}
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
          </div>

          {/* ==================================
              ASK YOUR DATA
          ================================== */}

          <div className="rounded-2xl border border-line bg-surface-1 p-6">
            {/* Header */}

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-cyan-500/10 p-3">
                  <Sparkles
                    size={26}
                    className="text-cyan"
                  />
                </div>

                <div>
                  <h2 className="text-2xl font-bold text-ink">
                    Ask Your Data
                  </h2>

                  <p className="mt-1 text-sm text-muted">
                    Ask questions about the uploaded dataset.
                  </p>
                </div>
              </div>

              {chatHistory.length > 0 && (
                <Button
                  plain
                  variant="secondary"
                  size="sm"
                  type="button"
                  onClick={handleClearChat}
                  disabled={askLoading}
                  className="hover:border-red-500/40 hover:text-red-300"
                  leftIcon={<Trash2 size={16} />}
                >
                  Clear Chat
                </Button>
              )}
            </div>

            {/* Dataset Information */}

            <div className="mt-5 rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-4">
              <div className="flex flex-wrap gap-3 text-sm">
                <span className="rounded-full bg-cyan-500/10 px-3 py-1 text-cyan">
                  {analysisData.summary?.rows ?? 0} rows
                </span>

                <span className="rounded-full bg-violet-500/10 px-3 py-1 text-violet-300">
                  {analysisData.summary?.columns ?? 0} columns
                </span>

                <span className="text-muted">
                  Questions are answered using your current dataset.
                </span>
              </div>
            </div>

            {/* Example Questions */}

            <div className="mt-6">
              <p className="mb-3 text-sm font-medium text-muted">
                Try an example
              </p>

              <div className="flex flex-wrap gap-2">
                {exampleQuestions.map(
                  (example) => (
                    <button
                      key={example}
                      type="button"
                      disabled={askLoading}
                      onClick={() =>
                        handleAskData(
                          example
                        )
                      }
                      className="rounded-full border border-line bg-bg-deep px-4 py-2 text-sm text-muted transition hover:border-cyan-500/50 hover:bg-cyan-500/10 hover:text-cyan disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {example}
                    </button>
                  )
                )}
              </div>
            </div>

            {/* ==================================
                Chat History
            ================================== */}

            {chatHistory.length > 0 && (
              <div className="mt-6 max-h-[500px] space-y-5 overflow-y-auto rounded-2xl border border-line bg-bg-deep p-5">
                {chatHistory.map(
                  (message) => (
                    <div
                      key={message.id}
                      className="space-y-4"
                    >
                      {/* User Question */}

                      <div className="flex justify-end">
                        <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-accent px-5 py-4 text-ink">
                          <div className="mb-2 flex items-center gap-2 text-xs font-medium text-ink">
                            <User size={14} />
                            You
                          </div>

                          <p className="text-sm leading-6">
                            {message.question}
                          </p>
                        </div>
                      </div>

                      {/* Data Analyzer Answer */}

                      <div className="flex justify-start">
                        <div className="max-w-[85%] rounded-2xl rounded-tl-sm border border-line bg-surface-1 px-5 py-4">
                          <div className="mb-2 flex items-center gap-2 text-xs font-medium text-cyan">
                            <Bot size={15} />
                            Ladora Data Analyzer
                          </div>

                          <p className="text-sm leading-6 text-ink">
                            {message.answer}
                          </p>

                          {message.type && (
                            <div className="mt-3">
                              <span className="rounded-full bg-surface-2 px-3 py-1 text-xs uppercase tracking-wide text-muted">
                                {message.type}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                )}

                {/* Loading Bubble */}

                {askLoading && (
                  <div className="flex justify-start">
                    <div className="rounded-2xl rounded-tl-sm border border-line bg-surface-1 px-5 py-4">
                      <div className="flex items-center gap-3 text-sm text-muted">
                        <Loader2
                          size={18}
                          className="animate-spin text-cyan"
                        />

                        Analyzing your dataset...
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Loading before first answer */}

            {askLoading &&
              chatHistory.length === 0 && (
                <div className="mt-6 flex items-center gap-3 rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-4 text-cyan">
                  <Loader2
                    size={20}
                    className="animate-spin"
                  />

                  Analyzing your dataset...
                </div>
              )}

            {/* Ask Error */}

            {askError && (
              <div className="mt-5 flex items-center gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-300">
                <AlertCircle size={20} />

                <span>
                  {askError}
                </span>
              </div>
            )}

            {/* ==================================
                Question Input
            ================================== */}

            <div className="mt-6">
              <label className="mb-2 block text-sm font-medium text-muted">
                Ask a question
              </label>

              <div className="flex gap-3">
                <textarea
                  value={question}
                  onChange={(event) => {
                    setQuestion(
                      event.target.value
                    );

                    if (askError) {
                      setAskError("");
                    }
                  }}
                  onKeyDown={
                    handleQuestionKeyDown
                  }
                  disabled={askLoading}
                  rows={2}
                  placeholder="Example: What is the average Monthly_Sales?"
                  className={`min-h-[56px] flex-1 resize-none disabled:opacity-60 ${fieldAreaClass}`}
                />

                <Button
                  plain
                  size="md"
                  type="button"
                  className="min-w-[120px]"
                  onClick={() =>
                    handleAskData()
                  }
                  disabled={
                    askLoading ||
                    !question.trim()
                  }
                >
                  {askLoading ? (
                    <Loader2
                      size={20}
                      className="animate-spin"
                    />
                  ) : (
                    <Send size={19} />
                  )}

                  {askLoading
                    ? "Asking..."
                    : "Ask Data"}
                </Button>
              </div>

              <p className="mt-2 text-xs text-faint">
                Press Enter to ask. Use Shift + Enter for a new line.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}