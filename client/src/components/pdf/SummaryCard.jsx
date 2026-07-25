import { Clipboard, FileText, Sparkles } from "lucide-react";

export default function SummaryCard({
  summary,
  loading,
  onGenerate,
}) {
  const copySummary = async () => {
    if (!summary) return;

    try {
      await navigator.clipboard.writeText(summary);
      alert("Summary copied successfully!");
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-700 rounded-xl p-6 shadow-lg">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className="bg-cyan-600 p-3 rounded-lg">
            <Sparkles size={22} />
          </div>

          <div>
            <h2 className="text-xl font-bold text-white">
              AI Summary
            </h2>

            <p className="text-gray-400 text-sm">
              Generate a concise summary of your PDF
            </p>
          </div>
        </div>

        {summary && (
          <button
            onClick={copySummary}
            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 px-4 py-2 rounded-lg transition"
          >
            <Clipboard size={18} />
            Copy
          </button>
        )}
      </div>

      {/* Body */}
      {loading ? (
        <div className="space-y-3 animate-pulse">
          <div className="h-4 bg-slate-700 rounded"></div>
          <div className="h-4 bg-slate-700 rounded w-5/6"></div>
          <div className="h-4 bg-slate-700 rounded w-4/6"></div>
          <div className="h-4 bg-slate-700 rounded w-3/6"></div>
        </div>
      ) : summary ? (
        <div className="bg-slate-950 border border-slate-700 rounded-xl p-5 max-h-[400px] overflow-y-auto whitespace-pre-wrap leading-7 text-gray-200">
          {summary}
        </div>
      ) : (
        <div className="text-center py-14">
          <FileText
            size={60}
            className="mx-auto text-gray-600 mb-4"
          />

          <h3 className="text-lg font-semibold text-white">
            No Summary Available
          </h3>

          <p className="text-gray-400 mt-2 mb-6">
            Generate an AI-powered summary of this PDF.
          </p>

          <button
            onClick={onGenerate}
            className="bg-cyan-600 hover:bg-cyan-700 px-6 py-3 rounded-lg font-medium transition"
          >
            Generate Summary
          </button>
        </div>
      )}
    </div>
  );
}