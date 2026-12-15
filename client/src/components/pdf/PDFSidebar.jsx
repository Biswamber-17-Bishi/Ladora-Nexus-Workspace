import { FileText, Loader2, Trash2 } from "lucide-react";

import UploadBox from "./UploadBox";

const formatSize = (size) => {
  if (!size) return "—";

  if (size >= 1024 * 1024) {
    return `${(size / (1024 * 1024)).toFixed(1)} MB`;
  }

  return `${Math.round(size / 1024)} KB`;
};

/**
 * Document library rail for PDF Intelligence.
 * Compact list rows (not stacked "cards") so names never collide with actions.
 */
export default function PDFSidebar({
  pdfs = [],
  loading = false,
  selectedPDF = null,
  uploading = false,
  onUpload,
  onSelect,
  onDelete,
}) {
  return (
    <aside
      aria-label="Document library"
      className="flex h-[380px] flex-col overflow-hidden rounded-2xl border border-line bg-surface-1 shadow-card lg:h-[560px] xl:h-full"
    >
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-line px-4 py-3">
        <h2 className="text-sm font-semibold text-ink">
          Documents
        </h2>

        <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-muted">
          {pdfs.length}
        </span>
      </div>

      {/* Upload */}
      <div className="shrink-0 px-3 pt-3">
        <UploadBox
          uploading={uploading}
          onUpload={onUpload}
        />
      </div>

      {/* List */}
      <div className="min-h-0 flex-1 overflow-y-auto px-2 py-3">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted">
            <Loader2
              size={16}
              aria-hidden="true"
              className="animate-spin"
            />
            Loading documents…
          </div>
        ) : pdfs.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-2 py-8 text-center">
            <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface-2 text-faint">
              <FileText size={18} aria-hidden="true" />
            </span>

            <p className="text-[13px] font-medium text-ink">
              No documents yet
            </p>

            <p className="mt-1 max-w-[190px] text-[11px] leading-5 text-faint">
              Upload a PDF to preview it and start asking questions.
            </p>
          </div>
        ) : (
          <ul className="space-y-1" aria-label="Uploaded documents">
            {pdfs.map((pdf) => {
              const isSelected = selectedPDF?._id === pdf._id;

              return (
                <li key={pdf._id}>
                  <div
                    className={`group relative flex items-center gap-2.5 rounded-xl border px-2.5 py-2 transition-colors ${
                      isSelected
                        ? "border-accent/40 bg-accent/10"
                        : "border-transparent hover:border-line hover:bg-surface-2/60"
                    }`}
                  >
                    {isSelected && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-accent"
                      />
                    )}

                    <span
                      aria-hidden="true"
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
                        isSelected
                          ? "bg-accent/20 text-cyan"
                          : "bg-surface-2 text-faint"
                      }`}
                    >
                      <FileText size={15} />
                    </span>

                    <button
                      type="button"
                      onClick={() => onSelect(pdf)}
                      aria-current={isSelected ? "true" : undefined}
                      className="min-w-0 flex-1 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
                    >
                      <span className="block truncate text-[13px] font-medium text-ink">
                        {pdf.originalName}
                      </span>

                      <span className="mt-0.5 block truncate text-[11px] text-faint">
                        {pdf.pages ? `${pdf.pages} pages` : "PDF"}
                        {" · "}
                        {formatSize(pdf.fileSize)}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDelete(pdf._id)}
                      aria-label={`Delete ${pdf.originalName}`}
                      title="Delete document"
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-faint outline-none transition-colors hover:bg-red-500/10 hover:text-red-400 focus-visible:ring-2 focus-visible:ring-red-400/60"
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );
}
