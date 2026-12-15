import { useEffect, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import {
  ChevronLeft,
  ChevronRight,
  FileText,
  FileWarning,
  Loader2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

import Button from "../ui/Button";
import BASE_URL from "../../services/api";

import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";

// Configure PDF.js worker (CDN)
pdfjs.GlobalWorkerOptions.workerSrc =
  `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

const MIN_ZOOM = 0.75;
const MAX_ZOOM = 2.5;
const ZOOM_STEP = 0.15;

/**
 * Document canvas for PDF Intelligence.
 * The page is width-fitted to the available canvas (like a desktop PDF app),
 * so it never spills out of its panel or clips text.
 */
export default function PDFViewer({ pdf, className = "" }) {
  const canvasRef = useRef(null);

  const [numPages, setNumPages] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [baseWidth, setBaseWidth] = useState(0);

  // Measure the canvas so the page renders at its width.
  useEffect(() => {
    const el = canvasRef.current;

    if (!el) return undefined;

    const measure = () =>
      setBaseWidth(Math.max(0, el.clientWidth - 32));

    measure();

    if (typeof ResizeObserver === "undefined") return undefined;

    const observer = new ResizeObserver(measure);
    observer.observe(el);

    return () => observer.disconnect();
  }, [pdf?._id]);

  if (!pdf) {
    return (
      <div
        className={`flex flex-col items-center justify-center rounded-2xl border border-line bg-surface-1 p-6 text-center shadow-card ${className}`}
      >
        <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-line bg-surface-2 text-faint">
          <FileText size={26} aria-hidden="true" />
        </span>

        <p className="text-sm font-medium text-ink">
          No document selected
        </p>

        <p className="mt-1 max-w-[240px] text-xs leading-5 text-faint">
          Choose a PDF from the library to preview it here.
        </p>
      </div>
    );
  }

  const pdfUrl = `${BASE_URL.replace(/\/api\/?$/, "")}/uploads/pdfs/${pdf.fileName}`;
  const pageWidth = Math.max(
    240,
    Math.round((baseWidth || 620) * zoom)
  );

  return (
    <div
      className={`flex flex-col overflow-hidden rounded-2xl border border-line bg-surface-1 shadow-card ${className}`}
    >
      {/* Toolbar */}
      <div className="shrink-0 border-b border-line">
        <div className="flex items-center gap-2 px-3 pb-1.5 pt-2.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-red-500/10 text-red-400">
            <FileText size={14} aria-hidden="true" />
          </span>

          <p
            className="min-w-0 flex-1 truncate text-[13px] font-medium text-ink"
            title={pdf.originalName}
          >
            {pdf.originalName}
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 px-2 pb-2">
          {/* Pagination */}
          <div className="flex items-center gap-0.5">
            <Button
              plain
              size="icon"
              variant="ghost"
              onClick={() =>
                setPageNumber((p) => Math.max(1, p - 1))
              }
              disabled={pageNumber <= 1}
              aria-label="Previous page"
            >
              <ChevronLeft size={16} aria-hidden="true" />
            </Button>

            <span
              className="min-w-[4.5rem] text-center text-xs tabular-nums text-muted"
              aria-live="polite"
            >
              Page {pageNumber} of {numPages || "–"}
            </span>

            <Button
              plain
              size="icon"
              variant="ghost"
              onClick={() =>
                setPageNumber((p) =>
                  Math.min(numPages || p, p + 1)
                )
              }
              disabled={!numPages || pageNumber >= numPages}
              aria-label="Next page"
            >
              <ChevronRight size={16} aria-hidden="true" />
            </Button>
          </div>

          {/* Zoom */}
          <div className="flex items-center gap-0.5">
            <Button
              plain
              size="icon"
              variant="ghost"
              onClick={() =>
                setZoom((z) => Math.max(MIN_ZOOM, z - ZOOM_STEP))
              }
              disabled={zoom <= MIN_ZOOM}
              aria-label="Zoom out"
            >
              <ZoomOut size={16} aria-hidden="true" />
            </Button>

            <span className="min-w-[3rem] text-center text-xs tabular-nums text-muted">
              {Math.round(zoom * 100)}%
            </span>

            <Button
              plain
              size="icon"
              variant="ghost"
              onClick={() =>
                setZoom((z) => Math.min(MAX_ZOOM, z + ZOOM_STEP))
              }
              disabled={zoom >= MAX_ZOOM}
              aria-label="Zoom in"
            >
              <ZoomIn size={16} aria-hidden="true" />
            </Button>
          </div>
        </div>
      </div>

      {/* Canvas */}
      <div
        ref={canvasRef}
        aria-label="PDF viewer"
        className="min-h-0 flex-1 overflow-auto overscroll-contain bg-bg-deep/60 p-4"
      >
        <div className="mx-auto w-max">
          <Document
            key={pdf._id}
            file={pdfUrl}
            loading={
              <div className="flex w-[280px] items-center justify-center gap-2 py-24 text-sm text-muted">
                <Loader2
                  size={18}
                  aria-hidden="true"
                  className="animate-spin"
                />
                Loading document…
              </div>
            }
            error={
              <div className="flex w-[280px] flex-col items-center gap-2 py-24 text-center text-sm text-muted">
                <FileWarning
                  size={22}
                  aria-hidden="true"
                  className="text-red-400"
                />
                Couldn’t load this PDF.
              </div>
            }
            onLoadSuccess={({ numPages: total }) => {
              // Fresh document → first page at 100%.
              setNumPages(total);
              setPageNumber(1);
              setZoom(1);
            }}
            onLoadError={(err) => {
              console.error("PDF Error:", err);
            }}
          >
            <Page
              pageNumber={pageNumber}
              width={pageWidth}
              renderTextLayer
              renderAnnotationLayer
              className="overflow-hidden rounded-md shadow-raised ring-1 ring-black/30"
              loading={
                <div className="flex w-[280px] items-center justify-center py-24">
                  <Loader2
                    size={18}
                    aria-hidden="true"
                    className="animate-spin text-muted"
                  />
                </div>
              }
            />
          </Document>
        </div>
      </div>
    </div>
  );
}
