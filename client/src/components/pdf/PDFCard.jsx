export default function PDFCard({ pdf, onDelete }) {
  const formatFileSize = (size) => {
    if (!size) return "0 KB";

    if (size >= 1024 * 1024) {
      return `${(size / (1024 * 1024)).toFixed(2)} MB`;
    }

    return `${(size / 1024).toFixed(2)} KB`;
  };

  return (
    <div className="bg-slate-800 border border-slate-700 rounded-xl p-5 hover:border-cyan-500 transition-all">
      <div className="flex items-start justify-between">
        {/* Left */}
        <div className="flex gap-4">
          <div className="w-14 h-14 rounded-lg bg-red-600 flex items-center justify-center text-2xl">
            📄
          </div>

          <div>
            <h3 className="font-semibold text-lg break-all">
              {pdf.originalName}
            </h3>

            <div className="text-sm text-gray-400 mt-2 space-y-1">
              <p>Pages: {pdf.pages}</p>
              <p>Size: {formatFileSize(pdf.fileSize)}</p>

              <p>
                Uploaded:{" "}
                {new Date(pdf.createdAt).toLocaleDateString()}
              </p>
            </div>
          </div>
        </div>

        {/* Delete */}
        <button
          onClick={(e) => {
            e.stopPropagation(); // Prevent selecting the PDF when deleting
            onDelete(pdf._id);
          }}
          className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg transition"
        >
          Delete
        </button>
      </div>

      {/* Future Actions */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mt-6">
        <button
          disabled
          className="bg-slate-700 py-2 rounded-lg opacity-50 cursor-not-allowed"
        >
          👁 View
        </button>

        <button
          disabled
          className="bg-slate-700 py-2 rounded-lg opacity-50 cursor-not-allowed"
        >
          🤖 AI Chat
        </button>

        <button
          disabled
          className="bg-slate-700 py-2 rounded-lg opacity-50 cursor-not-allowed"
        >
          📝 Summary
        </button>

        <button
          disabled
          className="bg-slate-700 py-2 rounded-lg opacity-50 cursor-not-allowed"
        >
          ❓ MCQs
        </button>

        <button
          disabled
          className="bg-slate-700 py-2 rounded-lg opacity-50 cursor-not-allowed"
        >
          🎤 Interview
        </button>
      </div>
    </div>
  );
}