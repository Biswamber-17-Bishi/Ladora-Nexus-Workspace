import PDFCard from "./PDFCard";

export default function PDFSidebar({
  pdfs = [],
  loading = false,
  selectedPDF = null,
  onSelect,
  onDelete,
}) {
  return (
    <div className="rounded-card border border-line bg-surface-1 p-5 h-full">
      <h2 className="text-xl font-semibold mb-5">
        Uploaded PDFs
      </h2>

      {loading ? (
        <p className="text-muted">
          Loading PDFs...
        </p>
      ) : pdfs.length === 0 ? (
        <div className="text-center text-muted py-12">
          <div className="text-5xl mb-3">📄</div>

          <p>No PDFs uploaded yet.</p>
        </div>
      ) : (
        <div className="space-y-4 max-h-[650px] overflow-y-auto pr-1">
          {pdfs.map((pdf) => (
            <div
              key={pdf._id}
              className={`rounded-xl transition cursor-pointer ${
                selectedPDF?._id === pdf._id
                  ? "ring-2 ring-blue-500"
                  : ""
              }`}
              onClick={() => onSelect(pdf)}
            >
              <PDFCard
                pdf={pdf}
                onDelete={onDelete}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}