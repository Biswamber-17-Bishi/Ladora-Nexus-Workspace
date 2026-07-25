export default function UploadBox({
  uploading,
  onUpload,
}) {
  return (
    <div className="bg-slate-900 rounded-xl border border-slate-700 p-6 mb-8">
      <label className="cursor-pointer flex flex-col items-center justify-center border-2 border-dashed border-slate-600 rounded-lg p-10 hover:border-cyan-500 transition">
        <span className="text-lg font-semibold">
          {uploading
            ? "Uploading..."
            : "Click to Upload PDF"}
        </span>

        <span className="text-sm text-gray-400 mt-2">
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