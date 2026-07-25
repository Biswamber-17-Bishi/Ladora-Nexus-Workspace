import { useEffect, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";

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
      <div className="bg-slate-900 border border-slate-700 rounded-xl h-[700px] flex items-center justify-center text-gray-400">
        Select a PDF to preview.
      </div>
    );
  }

  const pdfUrl = `http://localhost:5000/uploads/pdfs/${pdf.fileName}`;

  return (
    <div className="bg-slate-900 border border-slate-700 rounded-xl h-[700px] flex flex-col">

      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-700 p-4">
        <h2 className="font-semibold truncate">
          {pdf.originalName}
        </h2>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setScale((s) => Math.max(0.6, s - 0.2))}
            className="px-3 py-1 rounded bg-slate-700 hover:bg-slate-600"
          >
            −
          </button>

          <span>{Math.round(scale * 100)}%</span>

          <button
            onClick={() => setScale((s) => Math.min(3, s + 0.2))}
            className="px-3 py-1 rounded bg-slate-700 hover:bg-slate-600"
          >
            +
          </button>
        </div>
      </div>

      {/* PDF Viewer */}
      <div className="flex-1 overflow-auto flex justify-center p-4">
        <Document
          file={pdfUrl}
          loading={<p className="text-gray-400">Loading PDF...</p>}
          error={<p className="text-red-500">Failed to load PDF.</p>}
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
      <div className="border-t border-slate-700 p-4 flex justify-center items-center gap-4">
        <button
          disabled={pageNumber <= 1}
          onClick={() => setPageNumber((p) => p - 1)}
          className="px-4 py-2 rounded bg-slate-700 hover:bg-slate-600 disabled:opacity-40"
        >
          ◀ Previous
        </button>

        <span>
          Page {pageNumber} / {numPages || 0}
        </span>

        <button
          disabled={pageNumber >= numPages}
          onClick={() => setPageNumber((p) => p + 1)}
          className="px-4 py-2 rounded bg-slate-700 hover:bg-slate-600 disabled:opacity-40"
        >
          Next ▶
        </button>
      </div>

    </div>
  );
}