import { useState } from "react";
import toast from "react-hot-toast";
import { analyzeResume } from "../../services/resumeService";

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
    <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-white">
          ATS Resume Analyzer
        </h2>

        <button
          onClick={handleAnalyze}
          disabled={loading}
          className="rounded-xl bg-indigo-600 px-5 py-2 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          {loading ? "Analyzing..." : "Analyze Resume"}
        </button>
      </div>

      {!report && (
        <p className="mt-6 text-slate-400">
          Click <strong>Analyze Resume</strong> to generate your ATS report.
        </p>
      )}

      {report && (
        <div className="mt-8 space-y-6">

          <div className="grid grid-cols-2 gap-4">

            <div className="rounded-xl bg-slate-800 p-4">
              <h3 className="text-slate-400">ATS Score</h3>
              <p className="mt-2 text-4xl font-bold text-green-400">
                {report.score}/100
              </p>
            </div>

            <div className="rounded-xl bg-slate-800 p-4">
              <h3 className="text-slate-400">Grammar</h3>
              <p className="mt-2 text-3xl font-bold text-white">
                {report.grammar}/10
              </p>
            </div>

            <div className="rounded-xl bg-slate-800 p-4">
              <h3 className="text-slate-400">Professionalism</h3>
              <p className="mt-2 text-3xl font-bold text-white">
                {report.professionalism}/10
              </p>
            </div>

            <div className="rounded-xl bg-slate-800 p-4">
              <h3 className="text-slate-400">Technical Skills</h3>
              <p className="mt-2 text-3xl font-bold text-white">
                {report.technicalSkills}/10
              </p>
            </div>

          </div>

          <div className="rounded-xl bg-slate-800 p-5">
            <h3 className="mb-3 text-lg font-bold text-green-400">
              Strengths
            </h3>

            <ul className="list-disc space-y-2 pl-5 text-slate-300">
              {report.strengths?.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl bg-slate-800 p-5">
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

          <div className="rounded-xl bg-slate-800 p-5">
            <h3 className="mb-3 text-lg font-bold text-blue-400">
              Suggestions
            </h3>

            <ul className="list-disc space-y-2 pl-5 text-slate-300">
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