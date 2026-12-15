import { Upload } from "lucide-react";

/**
 * Compact upload control used at the top of the document rail.
 * The whole row is a label, so clicking anywhere opens the file picker.
 */
export default function UploadBox({ uploading = false, onUpload }) {
  return (
    <label className="group flex cursor-pointer items-center gap-2.5 rounded-xl border border-dashed border-line bg-surface-2/40 px-2.5 py-2.5 transition-colors hover:border-accent/60 hover:bg-accent/5 focus-within:border-accent">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent">
        <Upload size={15} aria-hidden="true" />
      </span>

      <span className="min-w-0 flex-1">
        <span className="block truncate text-[12px] font-medium text-ink">
          {uploading ? "Uploading…" : "Upload PDF"}
        </span>

        <span className="block truncate text-[11px] text-faint">
          PDF · up to 20 MB
        </span>
      </span>

      <input
        type="file"
        accept=".pdf"
        onChange={onUpload}
        aria-label="Upload a PDF"
        disabled={uploading}
        className="sr-only"
      />
    </label>
  );
}
