import { useState } from "react";
import toast from "react-hot-toast";
import { Copy, Sparkles } from "lucide-react";

import { generateCoverLetter } from "../../services/resumeService";
import Button from "../ui/Button";
import { fieldClass, fieldAreaClass } from "../../styles/fieldClasses";

export default function CoverLetterSection({ resumeData, embedded = false }) {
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
        toast.success("Cover letter generated!");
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

  // Enter generates the letter; Shift+Enter keeps a new line in the
  // job-description box.
  const handleKeyDown = (event) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      if (!loading) handleGenerate();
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
    <div className={embedded ? "space-y-4" : "module-surface space-y-4 p-5 sm:p-6"}>
      <div>
        <h2 className="text-lg font-semibold text-ink">AI cover letter</h2>
        <p className="mt-1 text-sm leading-6 text-muted">
          Turn your saved resume into a role-specific cover letter.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="cover-company"
            className="mb-1.5 block text-xs font-medium text-muted"
          >
            Company
          </label>
          <input
            id="cover-company"
            type="text"
            placeholder="e.g. Google"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            onKeyDown={handleKeyDown}
            className={fieldClass}
          />
        </div>

        <div>
          <label
            htmlFor="cover-role"
            className="mb-1.5 block text-xs font-medium text-muted"
          >
            Job title
          </label>
          <input
            id="cover-role"
            type="text"
            placeholder="e.g. Frontend Engineer"
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
            onKeyDown={handleKeyDown}
            className={fieldClass}
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="cover-description"
          className="mb-1.5 block text-xs font-medium text-muted"
        >
          Job description <span className="text-faint">(optional)</span>
        </label>
        <textarea
          id="cover-description"
          rows={5}
          placeholder="Paste the job description for a more tailored letter…"
          value={jobDescription}
          onChange={(e) => setJobDescription(e.target.value)}
          onKeyDown={handleKeyDown}
          className={fieldAreaClass}
        />
      </div>

      <Button
        plain
        variant="module"
        size="md"
        onClick={handleGenerate}
        disabled={loading}
        loading={loading}
        leftIcon={<Sparkles size={17} />}
      >
        {loading ? "Generating…" : "Generate cover letter"}
      </Button>

      {coverLetter && (
        <div className="rounded-xl border border-line bg-bg-deep/50">
          <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
            <h3 className="text-sm font-semibold text-ink">Generated letter</h3>

            <Button
              plain
              variant="ghost"
              size="sm"
              onClick={handleCopy}
              leftIcon={<Copy size={15} />}
            >
              Copy
            </Button>
          </div>

          <div className="max-h-[420px] overflow-y-auto whitespace-pre-wrap break-words px-4 py-4 text-sm leading-7 text-muted">
            {coverLetter}
          </div>
        </div>
      )}
    </div>
  );
}
