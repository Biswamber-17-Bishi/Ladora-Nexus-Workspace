import { useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  CheckCircle2,
  Database,
  FileSpreadsheet,
  Loader2,
  RefreshCw,
  UploadCloud,
} from "lucide-react";

import Button from "../ui/Button";
import Panel from "../shared/Panel";
import { uploadDataset } from "../../services/laddloService";
import { Badge, ErrorNote, ScoreRing } from "./ui";
import { formatNumber } from "./formatters";

const TABULAR = [".csv", ".tsv", ".xlsx", ".xls", ".json"];
const DOCUMENTS = [".pdf", ".docx", ".doc", ".txt", ".md"];
const IMAGES = [".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp"];
const VIDEOS = [".mp4", ".mov", ".avi", ".webm", ".mkv", ".m4v", ".mpeg", ".mpg"];

const SUPPORTED = [...TABULAR, ...DOCUMENTS, ...IMAGES, ...VIDEOS];
const MAX_DOCUMENT = 50 * 1024 * 1024;
const MAX_VIDEO = 200 * 1024 * 1024;

const extensionOf = (name) => {
  const index = String(name || "").lastIndexOf(".");
  return index >= 0 ? String(name).slice(index).toLowerCase() : "";
};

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

export default function DatasetUploader({
  datasets = [],
  activeId,
  status,
  loadingList,
  onSelect,
  onUploaded,
  onRefresh,
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [file, setFile] = useState(null);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const validate = (candidate) => {
    const extension = extensionOf(candidate.name);

    if (!SUPPORTED.includes(extension)) {
      return `Unsupported file type “${extension || "unknown"}”. Use CSV, TSV, Excel, JSON, PDF, Word, text, image or video.`;
    }

    const limit = VIDEOS.includes(extension) ? MAX_VIDEO : MAX_DOCUMENT;

    if (candidate.size > limit) {
      return `File is ${(candidate.size / 1024 / 1024).toFixed(1)} MB. The limit for this type is ${limit / 1024 / 1024} MB.`;
    }

    return "";
  };

  const choose = (candidate) => {
    if (!candidate) return;

    const problem = validate(candidate);

    if (problem) {
      setError(problem);
      setFile(null);
      return;
    }

    setError("");
    setFile(candidate);
  };

  const submit = async () => {
    if (!file || uploading) return;

    setUploading(true);
    setProgress(0);
    setError("");

    try {
      const data = await uploadDataset(file, setProgress);
      toast.success("Dataset uploaded and profiled.");
      setFile(null);
      onUploaded?.(data.dataset);
    } catch (uploadError) {
      setError(uploadError.message || "Upload failed.");
      toast.error(uploadError.message || "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[1.25fr_1fr]">
      <Panel
        icon={UploadCloud}
        eyebrow="Step 1"
        title="Upload a dataset"
        description="CSV, TSV, Excel or JSON are read directly. PDFs, Word files, images and video are converted into a table with AI-assisted extraction."
        actions={
          <Button plain size="sm" variant="secondary" onClick={onRefresh} loading={loadingList}>
            <RefreshCw size={14} /> Refresh
          </Button>
        }
      >
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            choose(event.dataTransfer.files?.[0]);
          }}
          className={`rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${
            dragging
              ? "border-[var(--module)] bg-[var(--module-soft)]"
              : "border-line bg-surface-2/60"
          }`}
        >
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--module-soft)] text-[var(--module-text)]">
            <FileSpreadsheet size={22} />
          </span>
          <p className="mt-3 text-sm font-semibold text-ink">
            Drag a file here, or browse
          </p>
          <p className="mt-1 text-xs leading-5 text-muted">
            50 MB for documents and spreadsheets · 200 MB for video. The original
            file is preserved so you can always reset.
          </p>

          <input
            ref={inputRef}
            type="file"
            className="sr-only"
            onChange={(event) => choose(event.target.files?.[0])}
          />
          <Button
            plain
            size="sm"
            variant="secondary"
            className="mt-4"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
          >
            Browse files
          </Button>
        </div>

        {file && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface-1 p-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-ink">{file.name}</p>
              <p className="text-xs text-muted">
                {(file.size / 1024 / 1024).toFixed(2)} MB · {extensionOf(file.name)}
              </p>
            </div>
            <Button size="sm" onClick={submit} loading={uploading} disabled={uploading}>
              {uploading ? `Uploading ${progress}%` : "Upload & profile"}
            </Button>
          </div>
        )}

        {uploading && (
          <div className="mt-3">
            <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
              <div
                className="h-full rounded-full bg-[var(--module)] transition-all"
                style={{ width: `${Math.max(4, progress)}%` }}
              />
            </div>
            <p className="mt-1 flex items-center gap-1 text-xs text-muted">
              <Loader2 size={12} className="animate-spin" /> Reading and profiling the file…
            </p>
          </div>
        )}

        {error && <div className="mt-3"><ErrorNote>{error}</ErrorNote></div>}

        {status && !status.available && (
          <div className="mt-3 rounded-xl border border-amber-400/25 bg-amber-400/10 p-3 text-xs leading-5 text-amber-100">
            {status.starting ? (
              <span className="flex items-center gap-2">
                <Loader2 size={13} className="animate-spin" />
                Starting the local data engine. This takes a few seconds on first launch.
              </span>
            ) : (
              status.message ||
              "The local data engine is offline. Retry from the header or check the server console."
            )}
          </div>
        )}
      </Panel>

      <Panel
        icon={Database}
        eyebrow="Your workspace"
        title="Dataset history"
        description="Every dataset is private to your account. Select one to open its workspace."
      >
        {!datasets.length ? (
          <p className="rounded-xl border border-line bg-surface-2 p-4 text-sm text-muted">
            No datasets yet. Your uploads appear here.
          </p>
        ) : (
          <ul className="space-y-2">
            {datasets.map((dataset) => {
              const active = dataset.id === activeId;

              return (
                <li key={dataset.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(dataset.id)}
                    className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors ${
                      active
                        ? "border-[var(--module-ring)] bg-[var(--module-soft)]"
                        : "border-line bg-surface-1 hover:bg-surface-2"
                    }`}
                  >
                    <div className="shrink-0">
                      <ScoreRing score={dataset.qualityScore ?? 0} size={52} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">
                        {dataset.originalName}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted">
                        {formatNumber(dataset.rows)} rows · {dataset.columns} columns ·{" "}
                        {dateLabel(dataset.updatedAt || dataset.createdAt)}
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {dataset.verdict && <Badge tone="accent">{dataset.verdict}</Badge>}
                        {dataset.steps > 0 && <Badge>{dataset.steps} clean step(s)</Badge>}
                        {dataset.kind && dataset.kind !== "tabular" && (
                          <Badge tone="info">{dataset.kind}</Badge>
                        )}
                      </div>
                    </div>
                    {active && <CheckCircle2 size={18} className="shrink-0 text-[var(--module-text)]" />}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </div>
  );
}
