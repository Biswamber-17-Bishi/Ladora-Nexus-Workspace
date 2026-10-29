import { useState } from "react";
import toast from "react-hot-toast";
import { analyzeResume } from "../../services/resumeService";

import Button from "../ui/Button";

export default function ATSReview({ resumeData }) {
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

  return (
    <div className="rounded-card border border-line bg-surface-1 p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-ink">
          ATS Resume Analyzer
        </h2>

        <Button
          plain
          size="sm"
          onClick={handleAnalyze}
          disabled={loading}
        >
          {loading ? "Analyzing..." : "Analyze Resume"}
        </Button>
      </div>

      {!report && (
        <p className="mt-6 text-muted">
          Click <strong>Analyze Resume</strong> to generate your ATS report.
        </p>
      )}

      {report && (
        <div className="mt-8 space-y-6">

          <div className="grid grid-cols-2 gap-4">

            <div className="rounded-xl bg-surface-2 p-4">
              <h3 className="text-muted">ATS Score</h3>
              <p className="mt-2 text-4xl font-bold text-green-400">
                {report.score}/100
              </p>
            </div>

            <div className="rounded-xl bg-surface-2 p-4">
              <h3 className="text-muted">Grammar</h3>
              <p className="mt-2 text-3xl font-bold text-ink">
                {report.grammar}/10
              </p>
            </div>

            <div className="rounded-xl bg-surface-2 p-4">
              <h3 className="text-muted">Professionalism</h3>
              <p className="mt-2 text-3xl font-bold text-ink">
                {report.professionalism}/10
              </p>
            </div>

            <div className="rounded-xl bg-surface-2 p-4">
              <h3 className="text-muted">Technical Skills</h3>
              <p className="mt-2 text-3xl font-bold text-ink">
                {report.technicalSkills}/10
              </p>
            </div>

          </div>

          <div className="rounded-xl bg-surface-2 p-5">
            <h3 className="mb-3 text-lg font-bold text-green-400">
              Strengths
            </h3>

            <ul className="list-disc space-y-2 pl-5 text-muted">
              {report.strengths?.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl bg-surface-2 p-5">
            <h3 className="mb-3 text-lg font-bold text-yellow-400">
              Missing Keywords
            </h3>

            <div className="flex flex-wrap gap-2">
              {report.missingKeywords?.map((item, index) => (
                <span
                  key={index}
                  className="rounded-full bg-yellow-500/20 px-3 py-1 text-yellow-300"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-surface-2 p-5">
            <h3 className="mb-3 text-lg font-bold text-blue-400">
              Suggestions
            </h3>

            <ul className="list-disc space-y-2 pl-5 text-muted">
              {report.suggestions?.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </div>

        </div>
      )}
    </div>
  );
}