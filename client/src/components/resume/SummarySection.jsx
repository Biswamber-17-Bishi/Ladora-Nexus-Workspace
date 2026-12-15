import { fieldClass, fieldAreaClass } from "../../styles/fieldClasses";
import { Sparkles } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { generateAISummary } from "../../services/resumeService";
import Button from "../ui/Button";

export default function SummarySection({
  resumeData,
  setResumeData,
}) {
  const [loading, setLoading] = useState(false);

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
      <h2 className="text-xl font-semibold text-ink">
        AI Resume Summary
      </h2>

      {/* Job Title */}
      <div>
        <label
          htmlFor="resume-job-title"
          className="mb-2 block text-sm text-muted"
        >
          Job Title
        </label>

        <input
          id="resume-job-title"
          type="text"
          className={fieldClass}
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
        <p className="mb-2 block text-sm text-muted">
          Experience
        </p>

        <div className="rounded-xl border border-line bg-surface-2 px-4 py-3 text-sm text-muted">
          {experiences.length === 0
            ? "No experience added. Add experience in the Experience section below."
            : `${experiences.length} experience ${
                experiences.length === 1 ? "entry" : "entries"
              } added`}
        </div>

        <p className="mt-2 text-xs text-faint">
          AI will automatically use your Experience section when generating
          the summary.
        </p>
      </div>

      {/* Skills */}
      <div>
        <label
          htmlFor="resume-skills"
          className="mb-2 block text-sm text-muted"
        >
          Skills
        </label>

        <input
          id="resume-skills"
          type="text"
          className={fieldClass}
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
      <Button
        plain
        type="button"
        onClick={handleGenerate}
        disabled={loading}
        fullWidth
        leftIcon={<Sparkles size={18} />}
      >
        {loading
          ? "Generating..."
          : "Generate AI Summary"}
      </Button>

      {/* Summary */}
      <div>
        <label
          htmlFor="resume-summary"
          className="mb-2 block text-sm text-muted"
        >
          Professional Summary
        </label>

        <textarea
          id="resume-summary"
          rows={8}
          className={fieldAreaClass}
          placeholder="Your professional summary..."
          value={resumeData.summary || ""}
          onChange={handleSummaryChange}
        />
      </div>
    </div>
  );
}