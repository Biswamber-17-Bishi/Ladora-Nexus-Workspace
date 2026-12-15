/* eslint-disable react-hooks/set-state-in-effect -- pagination/search reset and async row fetches are driven by the active dataset. */
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Download,
  FileDown,
  Loader2,
  Rows3,
  Search,
  Sparkles,
} from "lucide-react";

import Button from "../ui/Button";
import Panel from "../shared/Panel";
import { downloadDataset, getRows } from "../../services/laddloService";
import { Badge, ErrorNote, ScoreRing, StatCard } from "./ui";
import { formatNumber, formatValue } from "./formatters";
import { fieldClass } from "../../styles/fieldClasses";

const severityTone = { high: "danger", medium: "warn", low: "info" };

export default function DatasetOverview({ dataset, onChanged }) {
  const [rows, setRows] = useState([]);
  const [columns, setColumns] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("");
  const [sortDir, setSortDir] = useState("asc");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState("");

  const profile = dataset?.profile || {};
  const allColumns = dataset?.columnNames || [];
  const numericColumns = Object.values(profile.columnTypes || {}).filter((type) =>
    /int|float|number|double|decimal/i.test(String(type))
  ).length;

  useEffect(() => {
    setPage(1);
    setSearch("");
    setSearchInput("");
    setSortBy("");
  }, [dataset?.id]);

  useEffect(() => {
    if (!dataset?.id) return undefined;

    let cancelled = false;
    setLoading(true);
    setError("");

    getRows(dataset.id, { page, pageSize: 25, search, sortBy, sortDir })
      .then((data) => {
        if (cancelled) return;
        setRows(data.rows || []);
        setColumns(data.columns || []);
        setTotal(data.total || 0);
        setPages(data.pages || 1);
      })
      .catch((loadError) => {
        if (!cancelled) setError(loadError.message || "Could not load rows.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [dataset?.id, page, search, sortBy, sortDir]);

  const download = async (format) => {
    setDownloading(format);

    try {
      await downloadDataset(dataset.id, format);
      toast.success(`${format.toUpperCase()} download started.`);
    } catch (downloadError) {
      toast.error(downloadError.message || "Download failed.");
    } finally {
      setDownloading("");
    }
  };

  if (!dataset) return null;

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Rows" value={formatNumber(profile.rows ?? dataset.rows)} hint="Current cleaned table" />
        <StatCard label="Columns" value={formatNumber(profile.columns ?? dataset.columns)} hint={`${numericColumns} numeric`} />
        <StatCard
          label="Missing cells"
          value={formatNumber(profile.missingTotal ?? 0)}
          hint={`${formatNumber(profile.duplicateRows ?? 0)} duplicate rows`}
          tone={profile.missingTotal > 0 ? "warn" : "good"}
        />
        <StatCard
          label="Cleaning steps"
          value={formatNumber((dataset.history || []).length)}
          hint={dataset.history?.length ? "Original preserved for reset" : "Untouched dataset"}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-[340px_1fr]">
        <Panel icon={Sparkles} title="Data quality" eyebrow="Profile">
          <div className="flex items-center gap-4">
            <ScoreRing score={profile.qualityScore ?? 0} />
            <div>
              <p className="text-lg font-semibold text-ink">{profile.verdict || "Unrated"}</p>
              <p className="mt-1 text-xs leading-5 text-muted">
                {formatNumber(profile.issuesTotal ?? 0)} finding(s) from the profiler.
                Scores are computed from missingness, duplicates, constant columns,
                whitespace, mixed types and outliers.
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-1.5">
            <Badge tone="accent">{dataset.kind || "tabular"}</Badge>
            <Badge>{dataset.extension}</Badge>
            {dataset.hasText && <Badge tone="info">source text stored</Badge>}
            {dataset.extraction?.note && <Badge tone="info">{dataset.extraction.note}</Badge>}
          </div>

          {dataset.note && <p className="mt-3 text-xs leading-5 text-muted">{dataset.note}</p>}
        </Panel>

        <Panel icon={AlertTriangle} title="Quality findings" eyebrow="What to fix">
          {!(profile.issues || []).length ? (
            <p className="rounded-xl border border-emerald-400/25 bg-emerald-400/10 p-4 text-sm text-emerald-100">
              No structural issues were detected. You can still review types and
              distributions in the analysis tab.
            </p>
          ) : (
            <ul className="max-h-[330px] space-y-2 overflow-y-auto pr-1">
              {profile.issues.map((issue, index) => (
                <li
                  key={`${issue.type}-${index}`}
                  className="flex items-start gap-3 rounded-xl border border-line bg-surface-1 p-3"
                >
                  <Badge tone={severityTone[issue.severity] || "neutral"}>
                    {issue.severity || "info"}
                  </Badge>
                  <div className="min-w-0">
                    <p className="text-sm text-ink">{issue.message}</p>
                    {issue.suggestion && (
                      <p className="mt-0.5 text-xs text-muted">{issue.suggestion}</p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel
        icon={Rows3}
        title="Dataset preview"
        eyebrow="Current table"
        description="Search, sort and page through every row. The original upload remains untouched."
        actions={
          <div className="flex flex-wrap gap-2">
            {[
              ["csv", "CSV"],
              ["xlsx", "Excel"],
              ["json", "JSON"],
            ].map(([format, label]) => (
              <Button
                key={format}
                plain
                size="sm"
                variant="secondary"
                onClick={() => download(format)}
                loading={downloading === format}
              >
                <Download size={13} /> {label}
              </Button>
            ))}
          </div>
        }
      >
        <form
          className="mb-3 flex flex-wrap items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            setPage(1);
            setSearch(searchInput.trim());
          }}
        >
          <label className="min-w-[200px] flex-1">
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-faint">
              Search all cells
            </span>
            <div className="relative">
              <Search size={15} className="pointer-events-none absolute left-3 top-3 text-faint" />
              <input
                className={`${fieldClass} pl-9`}
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="e.g. North, Alpha, 2024"
              />
            </div>
          </label>

          <label>
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-faint">
              Sort by
            </span>
            <select
              className={fieldClass}
              value={sortBy}
              onChange={(event) => {
                setPage(1);
                setSortBy(event.target.value);
              }}
            >
              <option value="">Original order</option>
              {allColumns.map((column) => (
                <option key={column} value={column}>{column}</option>
              ))}
            </select>
          </label>

          <label>
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-faint">
              Direction
            </span>
            <select
              className={fieldClass}
              value={sortDir}
              onChange={(event) => setSortDir(event.target.value)}
              disabled={!sortBy}
            >
              <option value="asc">Ascending</option>
              <option value="desc">Descending</option>
            </select>
          </label>

          <Button size="sm" type="submit" plain variant="secondary">
            Search
          </Button>
          {search && (
            <Button
              size="sm"
              plain
              variant="ghost"
              onClick={() => {
                setSearchInput("");
                setSearch("");
                setPage(1);
              }}
            >
              Clear
            </Button>
          )}
        </form>

        {error && <ErrorNote>{error}</ErrorNote>}

        <div className="overflow-x-auto rounded-xl border border-line">
          <table className="w-full text-left text-xs" style={{ minWidth: 640 }}>
            <thead className="bg-surface-2 text-[10px] uppercase tracking-[0.12em] text-faint">
              <tr>
                {columns.map((column) => (
                  <th key={column} className="whitespace-nowrap px-3 py-2 font-semibold">
                    {column}
                    {profile.columnTypes?.[column] && (
                      <span className="ml-1 font-normal normal-case text-faint">
                        {profile.columnTypes[column]}
                      </span>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={Math.max(columns.length, 1)} className="px-3 py-8 text-center text-muted">
                    <Loader2 size={16} className="mx-auto animate-spin" />
                  </td>
                </tr>
              ) : (
                rows.map((row, index) => (
                  <tr key={index} className="border-t border-line-soft hover:bg-surface-2/60">
                    {columns.map((column) => (
                      <td key={column} className="max-w-[260px] truncate px-3 py-2 text-muted" title={String(formatValue(row[column]))}>
                        {formatValue(row[column])}
                      </td>
                    ))}
                  </tr>
                ))
              )}
              {!loading && !rows.length && (
                <tr>
                  <td colSpan={Math.max(columns.length, 1)} className="px-3 py-6 text-center text-muted">
                    No rows match this view.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <span>
            {formatNumber(total)} row(s) · page {page} of {pages}
          </span>
          <div className="flex gap-2">
            <Button
              plain
              size="sm"
              variant="secondary"
              disabled={page <= 1 || loading}
              onClick={() => setPage((value) => Math.max(1, value - 1))}
            >
              <ChevronLeft size={14} /> Prev
            </Button>
            <Button
              plain
              size="sm"
              variant="secondary"
              disabled={page >= pages || loading}
              onClick={() => setPage((value) => Math.min(pages, value + 1))}
            >
              Next <ChevronRight size={14} />
            </Button>
          </div>
        </div>
      </Panel>

      <Panel
        icon={Columns3}
        title="Columns"
        eyebrow="Schema"
        description={`${allColumns.length} columns detected. Types come from the profiler and update after cleaning.`}
        actions={
          <Button plain size="sm" variant="ghost" onClick={onChanged}>
            <FileDown size={13} /> Refresh dataset
          </Button>
        }
      >
        <div className="flex flex-wrap gap-2">
          {allColumns.map((column) => (
            <span
              key={column}
              className="rounded-lg border border-line bg-surface-2 px-2.5 py-1.5 text-xs text-muted"
            >
              <span className="font-medium text-ink">{column}</span>
              <span className="ml-1 text-faint">{profile.columnTypes?.[column] || "—"}</span>
            </span>
          ))}
        </div>
      </Panel>
    </div>
  );
}
