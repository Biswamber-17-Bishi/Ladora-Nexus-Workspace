import { useState } from "react";
import toast from "react-hot-toast";
import { generateAISummary } from "../../services/resumeService";

export default function SummarySection({
  resumeData,
  setResumeData,
}) {
  const [loading, setLoading] = useState(false);

  const inputClass =
    "w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none focus:border-blue-500";

  // Always protect array-based fields
  const experiences = Array.isArray(resumeData.experience)
    ? resumeData.experience
    : [];

  const skills = Array.isArray(resumeData.skills)
    ? resumeData.skills
    : [];

  // Convert experience entries into text only for AI summary generation
  const getExperienceText = () => {
    if (experiences.length === 0) {
      return "Fresher / No professional experience";
    }

    return experiences
      .map((exp) => {
        const role = exp?.role || "";
        const company = exp?.company || "";
        const duration = exp?.duration || "";

        return [role, company, duration]
          .filter(Boolean)
          .join(" - ");
      })
      .filter(Boolean)
      .join("; ");
  };

  // ==========================
  // Summary Change
  // ==========================
  const handleSummaryChange = (e) => {
    setResumeData((prev) => ({
      ...prev,
      summary: e.target.value,
    }));
  };

  // ==========================
  // AI Summary Generator
  // ==========================
  const handleGenerate = async () => {
    if (!resumeData.jobTitle?.trim()) {
      toast.error("Please enter a job title first.");
      return;
    }

    try {
      setLoading(true);

      const result = await generateAISummary({
        jobTitle: resumeData.jobTitle.trim(),
        experience: getExperienceText(),
        skills,
      });

      if (result.success) {
        setResumeData((prev) => ({
          ...prev,
          summary: result.summary || "",
        }));

        toast.success("AI Summary Generated");
      } else {
        toast.error(
          result.message || "Failed to generate summary."
        );
      }
    } catch (error) {
      console.error("AI Summary Error:", error);
      toast.error("Failed to generate summary.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <h2 className="text-2xl font-bold text-white">
        AI Resume Summary
      </h2>

      {/* Job Title */}
      <div>
        <label className="mb-2 block text-sm text-slate-300">
          Job Title
        </label>

        <input
          type="text"
          className={inputClass}
          placeholder="Full Stack Developer"
          value={resumeData.jobTitle || ""}
          onChange={(e) =>
            setResumeData((prev) => ({
              ...prev,
              jobTitle: e.target.value,
            }))
          }
        />
      </div>

      {/* Experience Information */}
      <div>
        <label className="mb-2 block text-sm text-slate-300">
          Experience
        </label>

        <div className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm text-slate-400">
          {experiences.length === 0
            ? "No experience added. Add experience in the Experience section below."
            : `${experiences.length} experience ${
                experiences.length === 1 ? "entry" : "entries"
              } added`}
        </div>

        <p className="mt-2 text-xs text-slate-500">
          AI will automatically use your Experience section when generating
          the summary.
        </p>
      </div>

      {/* Skills */}
      <div>
        <label className="mb-2 block text-sm text-slate-300">
          Skills
        </label>

        <input
          type="text"
          className={inputClass}
          placeholder="React, Node.js, MongoDB"
          value={skills.join(", ")}
          onChange={(e) =>
            setResumeData((prev) => ({
              ...prev,

              skills: e.target.value
                .split(",")
                .map((skill) => skill.trim())
                .filter(Boolean),
            }))
          }
        />
      </div>

      {/* AI Generate Button */}
      <button
        type="button"
        onClick={handleGenerate}
        disabled={loading}
        className="w-full rounded-xl bg-purple-600 px-5 py-3 font-semibold text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading
          ? "Generating..."
          : "✨ Generate AI Summary"}
      </button>

      {/* Summary */}
      <div>
        <label className="mb-2 block text-sm text-slate-300">
          Professional Summary
        </label>

        <textarea
          rows={8}
          className={inputClass}
          placeholder="Your professional summary..."
          value={resumeData.summary || ""}
          onChange={handleSummaryChange}
        />
      </div>
    </div>
  );
}