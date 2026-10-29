import { useState } from "react";
import toast from "react-hot-toast";
import { generateCoverLetter } from "../../services/resumeService";

import Button from "../ui/Button";
import { fieldClass, fieldAreaClass } from "../../styles/fieldClasses";

export default function CoverLetterSection({ resumeData }) {
  const [company, setCompany] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [jobDescription, setJobDescription] = useState("");

  const [coverLetter, setCoverLetter] = useState("");
  const [loading, setLoading] = useState(false);

  const handleGenerate = async () => {
    if (!company.trim()) {
      toast.error("Please enter company name.");
      return;
    }

    if (!jobTitle.trim()) {
      toast.error("Please enter job title.");
      return;
    }

    try {
      setLoading(true);

      const result = await generateCoverLetter({
        company,
        jobTitle,
        jobDescription,
        resume: resumeData,
      });

      if (result.success) {
        setCoverLetter(result.coverLetter);
        toast.success("Cover Letter Generated!");
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      console.error(error);
      toast.error("Failed to generate cover letter.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(coverLetter);
      toast.success("Copied to clipboard!");
    } catch {
      toast.error("Failed to copy.");
    }
  };

  return (
    <div className="rounded-card border border-line bg-surface-1 p-6">

      <h2 className="mb-6 text-xl font-semibold text-ink">
        AI Cover Letter Generator
      </h2>

      <div className="space-y-4">

        <input
          type="text"
          placeholder="Company Name"
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          className={fieldClass}
        />

        <input
          type="text"
          placeholder="Job Title"
          value={jobTitle}
          onChange={(e) => setJobTitle(e.target.value)}
          className={fieldClass}
        />

        <textarea
          rows={6}
          placeholder="Paste Job Description (Optional)"
          value={jobDescription}
          onChange={(e) => setJobDescription(e.target.value)}
          className={fieldAreaClass}
        />

        <Button
          plain
          onClick={handleGenerate}
          disabled={loading}
        >
          {loading ? "Generating..." : "Generate Cover Letter"}
        </Button>

      </div>

      {coverLetter && (
        <div className="mt-8">

          <div className="mb-4 flex items-center justify-between">

            <h3 className="text-xl font-bold text-ink">
              Generated Cover Letter
            </h3>

            <Button
              plain
              size="sm"
              onClick={handleCopy}
            >
              Copy
            </Button>

          </div>

          <div className="whitespace-pre-wrap rounded-xl border border-line bg-surface-2 p-5 text-muted">
            {coverLetter}
          </div>

        </div>
      )}
    </div>
  );
}