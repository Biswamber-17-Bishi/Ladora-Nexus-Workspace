import { useEffect, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";

import Button from "../ui/Button";
import BASE_URL from "../../services/api";

import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";

// Configure PDF.js worker (CDN)
pdfjs.GlobalWorkerOptions.workerSrc =
  `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

export default function PDFViewer({ pdf }) {
  const [numPages, setNumPages] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [scale, setScale] = useState(1.2);

  useEffect(() => {
    setPageNumber(1);
  }, [pdf]);

  if (!pdf) {
    return (
      <div className="rounded-card border border-line bg-surface-1 h-[700px] flex items-center justify-center text-muted">
        Select a PDF to preview.
      </div>
    );
  }

  const pdfUrl = `${BASE_URL.replace(/\/api\/?$/, "")}/uploads/pdfs/${pdf.fileName}`;

  return (
    <div className="rounded-card border border-line bg-surface-1 h-[700px] flex flex-col">

      {/* Header */}
      <div className="flex items-center justify-between border-b border-line p-4">
        <h2 className="font-semibold truncate">
          {pdf.originalName}
        </h2>

        <div className="flex items-center gap-2">
          <Button
            plain
            size="sm"
            variant="secondary"
            onClick={() => setScale((s) => Math.max(0.6, s - 0.2))}
            aria-label="Zoom out"
          >
            −
          </Button>

          <span>{Math.round(scale * 100)}%</span>

          <Button
            plain
            size="sm"
            variant="secondary"
            onClick={() => setScale((s) => Math.min(3, s + 0.2))}
            aria-label="Zoom in"
          >
            +
          </Button>
        </div>
      </div>

      {/* PDF Viewer */}
      <div className="flex-1 overflow-auto flex justify-center p-4">
        <Document
          file={pdfUrl}
          loading={<p className="text-muted">Loading PDF...</p>}
          error={<p className="text-red-400">Failed to load PDF.</p>}
          onLoadSuccess={({ numPages }) => {
            setNumPages(numPages);
            setPageNumber(1);
          }}
          onLoadError={(err) => {
            console.error("PDF Error:", err);
          }}
        >
          <Page
            pageNumber={pageNumber}
            scale={scale}
            renderTextLayer
            renderAnnotationLayer
          />
        </Document>
      </div>

      {/* Footer */}
      <div className="border-t border-line p-4 flex justify-center items-center gap-4">
        <Button
          plain
          size="sm"
          variant="secondary"
          disabled={pageNumber <= 1}
          onClick={() => setPageNumber((p) => p - 1)}
        >
          ◀ Previous
        </Button>

        <span>
          Page {pageNumber} / {numPages || 0}
        </span>

        <Button
          plain
          size="sm"
          variant="secondary"
          disabled={pageNumber >= numPages}
          onClick={() => setPageNumber((p) => p + 1)}
        >
          Next ▶
        </Button>
      </div>

    </div>
  );
}