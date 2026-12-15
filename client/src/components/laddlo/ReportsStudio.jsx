import { useState } from "react";
import toast from "react-hot-toast";
import {
  Download,
  ExternalLink,
  FileArchive,
  FileCode2,
  FileDown,
  FileSpreadsheet,
  FileText,
  Loader2,
  ShieldCheck,
} from "lucide-react";

import Button from "../ui/Button";
import Panel from "../shared/Panel";
import {
  downloadDataset,
  downloadReport,
  openHtmlReport,
} from "../../services/laddloService";
import { Badge, ErrorNote, ScoreRing, StatCard } from "./ui";
import { formatNumber } from "./formatters";

const EXPORTS = [
  {
    key: "csv",
    label: "Cleaned CSV",
    description: "The current cleaned table as UTF-8 CSV.",
    icon: FileCode2,
    kind: "dataset",
    format: "csv",
  },
  {
    key: "xlsx",
    label: "Cleaned Excel",
    description: "The current table in an .xlsx workbook.",
    icon: FileSpreadsheet,
    kind: "dataset",
    format: "xlsx",
  },
  {
    key: "json",
    label: "Cleaned JSON",
    description: "Row records as a JSON array.",
    icon: FileArchive,
    kind: "dataset",
    format: "json",
  },
  {
    key: "html",
    label: "HTML report",
    description: "A styled report with charts, statistics and insights.",
    icon: ExternalLink,
    kind: "report",
    format: "html",
  },
  {
    key: "pdf",
    label: "PDF report",
    description: "A printable quality and analysis report.",
    icon: FileText,
    kind: "report",
    format: "pdf",
  },
  {
    key: "xlsx-report",
    label: "Excel analysis workbook",
    description: "Statistics, categories, correlations, insights and history sheets.",
    icon: FileSpreadsheet,
    kind: "report",
    format: "xlsx",
  },
  {
    key: "json-report",
    label: "JSON report bundle",
    description: "Machine-readable profile, statistics and insights.",
    icon: FileCode2,
    kind: "report",
    format: "json",
  },
];

export default function ReportsStudio({ dataset }) {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  if (!dataset) return null;

  const profile = dataset.profile || {};
  const history = dataset.history || [];

  const run = async (item) => {
    setBusy(item.key);
    setError("");

    try {
      if (item.kind === "dataset") {
        await downloadDataset(dataset.id, item.format);
        toast.success(`${item.label} downloaded.`);
      } else if (item.format === "html") {
        await openHtmlReport(dataset.id);
        toast.success("Report opened in a new tab.");
      } else {
        await downloadReport(dataset.id, item.format);
        toast.success(`${item.label} downloaded.`);
      }
    } catch (actionError) {
      setError(actionError.message || "The download failed.");
      toast.error(actionError.message || "The download failed.");
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Quality score" value={`${profile.qualityScore ?? "—"}/100`} hint={profile.verdict || "Unrated"} />
        <StatCard label="Rows" value={formatNumber(dataset.rows)} hint={`${formatNumber(dataset.columns)} columns`} />
        <StatCard label="Missing cells" value={formatNumber(profile.missingTotal ?? 0)} hint={`${formatNumber(profile.duplicateRows ?? 0)} duplicate rows`} tone={profile.missingTotal > 0 ? "warn" : "good"} />
        <StatCard label="Cleaning steps" value={formatNumber(history.length)} hint={history.length ? "Original preserved" : "Untouched dataset"} />
      </div>

      <Panel
        icon={ShieldCheck}
        eyebrow="Report summary"
        title="What the report contains"
        description="Reports are built from the current dataset. AI-written summaries only explain computed numbers and never invent values."
      >
        <div className="flex flex-wrap items-center gap-4">
          <ScoreRing score={profile.qualityScore ?? 0} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap gap-2">
              <Badge tone="accent">{dataset.kind || "tabular"}</Badge>
              <Badge>{dataset.extension}</Badge>
              <Badge>{formatNumber(profile.issuesTotal ?? 0)} findings</Badge>
              <Badge>{formatNumber(profile.missingTotal ?? 0)} missing</Badge>
            </div>
            <ul className="mt-3 grid gap-1.5 text-xs text-muted sm:grid-cols-2">
              <li>• Data-quality findings and cleaning history</li>
              <li>• Descriptive statistics and correlations</li>
              <li>• Categorical frequencies and group comparisons</li>
              <li>• Charts, computed insights and an executive summary</li>
            </ul>
            <p className="mt-2 text-[11px] text-faint">
              Correlation is reported as association. The report states that it is not evidence of causation.
            </p>
          </div>
        </div>

        {error && <div className="mt-3"><ErrorNote>{error}</ErrorNote></div>}
      </Panel>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel icon={Download} eyebrow="Data exports" title="Download the cleaned data">
          <ul className="space-y-2">
            {EXPORTS.filter((item) => item.kind === "dataset").map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.key} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface-1 p-3">
                  <div className="flex min-w-0 items-start gap-2">
                    <Icon size={16} className="mt-0.5 shrink-0 text-[var(--module-text)]" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink">{item.label}</p>
                      <p className="text-[11px] text-muted">{item.description}</p>
                    </div>
                  </div>
                  <Button plain size="sm" variant="secondary" onClick={() => run(item)} loading={busy === item.key} disabled={Boolean(busy)}>
                    <FileDown size={13} /> {item.format.toUpperCase()}
                  </Button>
                </li>
              );
            })}
          </ul>
        </Panel>

        <Panel icon={FileText} eyebrow="Reports" title="Download a full report">
          <ul className="space-y-2">
            {EXPORTS.filter((item) => item.kind === "report").map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.key} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface-1 p-3">
                  <div className="flex min-w-0 items-start gap-2">
                    <Icon size={16} className="mt-0.5 shrink-0 text-[var(--module-text)]" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink">{item.label}</p>
                      <p className="text-[11px] text-muted">{item.description}</p>
                    </div>
                  </div>
                  <Button plain size="sm" variant="secondary" onClick={() => run(item)} loading={busy === item.key} disabled={Boolean(busy)}>
                    {item.format === "html" ? <ExternalLink size={13} /> : <Download size={13} />}{" "}
                    {item.format === "html" ? "Open" : item.format.toUpperCase()}
                  </Button>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-[11px] text-faint">
            PDF and Excel generation can take a few seconds on large datasets. The original upload is never modified.
          </p>
        </Panel>
      </div>

      {busy && (
        <p className="flex items-center gap-2 text-sm text-muted">
          <Loader2 size={15} className="animate-spin" /> Preparing the file…
        </p>
      )}

      <Panel icon={FileArchive} eyebrow="History" title="Included cleaning trail">
        {!history.length ? (
          <p className="text-sm text-muted">No cleaning steps have been applied, so the report describes the upload as-is.</p>
        ) : (
          <ol className="space-y-2">
            {history.map((entry, index) => (
              <li key={`${entry.appliedAt}-${index}`} className="rounded-xl border border-line bg-surface-1 p-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium text-ink">{index + 1}. {entry.instruction || "Cleaning step"}</p>
                  <Badge tone={(entry.qualityAfter ?? 0) >= (entry.qualityBefore ?? 0) ? "good" : "warn"}>
                    {entry.qualityBefore ?? "—"} → {entry.qualityAfter ?? "—"}
                  </Badge>
                </div>
                <p className="mt-1 text-muted">
                  {formatNumber(entry.rowsBefore)} → {formatNumber(entry.rowsAfter)} rows · {entry.steps || 0} step(s)
                </p>
              </li>
            ))}
          </ol>
        )}
      </Panel>
    </div>
  );
}
