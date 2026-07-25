import { useState } from "react";
import toast from "react-hot-toast";
import { generateCoverLetter } from "../../services/resumeService";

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
    } catch (error) {
      toast.error("Failed to copy.");
    }
  };

  return (
    <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6">

      <h2 className="mb-6 text-2xl font-bold text-white">
        AI Cover Letter Generator
      </h2>

      <div className="space-y-4">

        <input
          type="text"
          placeholder="Company Name"
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          className="w-full rounded-xl border border-slate-700 bg-slate-800 p-3 text-white outline-none"
        />

        <input
          type="text"
          placeholder="Job Title"
          value={jobTitle}
          onChange={(e) => setJobTitle(e.target.value)}
          className="w-full rounded-xl border border-slate-700 bg-slate-800 p-3 text-white outline-none"
        />

        <textarea
          rows={6}
          placeholder="Paste Job Description (Optional)"
          value={jobDescription}
          onChange={(e) => setJobDescription(e.target.value)}
          className="w-full rounded-xl border border-slate-700 bg-slate-800 p-3 text-white outline-none"
        />

        <button
          onClick={handleGenerate}
          disabled={loading}
          className="rounded-xl bg-purple-600 px-6 py-3 font-semibold text-white hover:bg-purple-700 disabled:opacity-60"
        >
          {loading ? "Generating..." : "Generate Cover Letter"}
        </button>

      </div>

      {coverLetter && (
        <div className="mt-8">

          <div className="mb-4 flex items-center justify-between">

            <h3 className="text-xl font-bold text-white">
              Generated Cover Letter
            </h3>

            <button
              onClick={handleCopy}
              className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
            >
              Copy
            </button>

          </div>

          <div className="whitespace-pre-wrap rounded-xl border border-slate-700 bg-slate-800 p-5 text-slate-300">
            {coverLetter}
          </div>

        </div>
      )}
    </div>
  );
}