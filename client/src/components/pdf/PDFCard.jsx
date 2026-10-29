import Button from "../ui/Button";

export default function PDFCard({ pdf, onDelete }) {
  const formatFileSize = (size) => {
    if (!size) return "0 KB";

    if (size >= 1024 * 1024) {
      return `${(size / (1024 * 1024)).toFixed(2)} MB`;
    }

    return `${(size / 1024).toFixed(2)} KB`;
  };

  return (
    <div className="rounded-card border border-line bg-surface-1 p-5 transition-all hover:border-accent/40">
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

            <div className="text-sm text-muted mt-2 space-y-1">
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
        <Button
          plain
          size="sm"
          variant="danger"
          onClick={(e) => {
            e.stopPropagation(); // Prevent selecting the PDF when deleting
            onDelete(pdf._id);
          }}
        >
          Delete
        </Button>
      </div>

      {/* Future Actions */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mt-6">
        <Button
          plain
          size="sm"
          variant="secondary"
          disabled
        >
          👁 View
        </Button>

        <Button
          plain
          size="sm"
          variant="secondary"
          disabled
        >
          🤖 AI Chat
        </Button>

        <Button
          plain
          size="sm"
          variant="secondary"
          disabled
        >
          📝 Summary
        </Button>

        <Button
          plain
          size="sm"
          variant="secondary"
          disabled
        >
          ❓ MCQs
        </Button>

        <Button
          plain
          size="sm"
          variant="secondary"
          disabled
        >
          🎤 Interview
        </Button>
      </div>
    </div>
  );
}