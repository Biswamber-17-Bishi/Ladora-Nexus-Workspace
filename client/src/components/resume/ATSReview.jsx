import { useState } from "react";
import toast from "react-hot-toast";
import { Gauge, Sparkles, TriangleAlert } from "lucide-react";

import { analyzeResume } from "../../services/resumeService";
import Button from "../ui/Button";

const scoreTone = (score) => {
  if (score >= 80) return { text: "text-emerald-400", bar: "bg-emerald-400" };
  if (score >= 60) return { text: "text-amber-300", bar: "bg-amber-400" };
  return { text: "text-red-400", bar: "bg-red-400" };
};

export default function ATSReview({ resumeData, embedded = false }) {
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState(null);

  const handleAnalyze = async () => {
    try {
      setLoading(true);

      const result = await analyzeResume(resumeData);

      if (result.success) {
        setReport(result.analysis);
        toast.success("Resume analyzed successfully!");
      } else {
        toast.error(result.message || "Analysis failed.");
      }
    } catch (error) {
      console.error(error);
      toast.error("Failed to analyze resume.");
    } finally {
      setLoading(false);
    }
  };

  const score = Number(report?.score) || 0;
  const tone = scoreTone(score);

  return (
    <div className={embedded ? "space-y-5" : "module-surface space-y-5 p-5 sm:p-6"}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-ink">ATS resume check</h2>
          <p className="mt-1 text-sm leading-6 text-muted">
            Score your resume against common applicant-tracking rules.
          </p>
        </div>

        <Button
          plain
          variant="module"
          size="sm"
          onClick={handleAnalyze}
          disabled={loading}
          loading={loading}
          leftIcon={<Sparkles size={16} />}
        >
          {loading ? "Analyzing…" : report ? "Re-analyze" : "Analyze resume"}
        </Button>
      </div>

      {!report && (
        <div className="rounded-xl border border-dashed border-line bg-bg-deep/40 p-6 text-center">
          <span className="module-icon mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl">
            <Gauge size={20} aria-hidden="true" />
          </span>
          <p className="text-sm font-medium text-ink">No report yet</p>
          <p className="mx-auto mt-1 max-w-sm text-xs leading-6 text-faint">
            Run the analyzer to get an ATS score, grammar and professionalism
            ratings, missing keywords, and concrete suggestions.
          </p>
        </div>
      )}

      {report && (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-line bg-bg-deep/40 p-4 sm:col-span-2">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-muted">ATS score</p>
                  <p className={`mt-1 text-4xl font-bold ${tone.text}`}>
                    {score}
                    <span className="text-lg font-medium text-faint">/100</span>
                  </p>
                </div>
                <Gauge size={28} className={tone.text} aria-hidden="true" />
              </div>

              <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-2">
                <div
                  className={`h-full rounded-full transition-[width] duration-500 ${tone.bar}`}
                  style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
                />
              </div>
            </div>

            {[
              { label: "Grammar", value: report.grammar, max: 10 },
              { label: "Professionalism", value: report.professionalism, max: 10 },
              { label: "Technical skills", value: report.technicalSkills, max: 10 },
            ].map((metric) => (
              <div key={metric.label} className="rounded-xl border border-line bg-bg-deep/40 p-4">
                <p className="text-xs font-medium text-muted">{metric.label}</p>
                <p className="mt-1 text-2xl font-bold text-ink">
                  {metric.value}
                  <span className="text-sm font-medium text-faint">/{metric.max}</span>
                </p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2">
                  <div
                    className="module-btn h-full rounded-full"
                    style={{
                      width: `${Math.min(
                        100,
                        (Number(metric.value) / metric.max) * 100
                      )}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          {report.strengths?.length > 0 && (
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-4">
              <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-emerald-300">
                <Sparkles size={15} aria-hidden="true" />
                Strengths
              </h3>
              <ul className="space-y-1.5 text-sm leading-6 text-muted">
                {report.strengths.map((item, index) => (
                  <li key={index} className="flex gap-2">
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-emerald-400" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {report.missingKeywords?.length > 0 && (
            <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-4">
              <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-amber-300">
                <TriangleAlert size={15} aria-hidden="true" />
                Missing keywords
              </h3>
              <div className="flex flex-wrap gap-2">
                {report.missingKeywords.map((item, index) => (
                  <span
                    key={index}
                    className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-200"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          )}

          {report.suggestions?.length > 0 && (
            <div className="rounded-xl border border-line bg-bg-deep/40 p-4">
              <h3 className="mb-2 text-sm font-semibold text-ink">Suggestions</h3>
              <ul className="space-y-1.5 text-sm leading-6 text-muted">
                {report.suggestions.map((item, index) => (
                  <li key={index} className="flex gap-2">
                    <span className="module-text mt-2 h-1 w-1 shrink-0 rounded-full bg-current" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
