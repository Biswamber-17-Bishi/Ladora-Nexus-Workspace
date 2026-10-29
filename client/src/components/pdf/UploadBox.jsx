export default function UploadBox({
  uploading,
  onUpload,
}) {
  return (
    <div className="rounded-card border border-line bg-surface-1 p-6 mb-8">
      <label className="cursor-pointer flex flex-col items-center justify-center border-2 border-dashed border-line rounded-lg p-10 hover:border-accent transition">
        <span className="text-lg font-semibold">
          {uploading
            ? "Uploading..."
            : "Click to Upload PDF"}
        </span>

        <span className="text-sm text-muted mt-2">
          Only PDF files (Maximum 20 MB)
        </span>

        <input
          type="file"
          accept=".pdf"
          onChange={onUpload}
          className="hidden"
        />
      </label>
    </div>
  );
}