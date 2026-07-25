import { Plus, Trash2, Sparkles } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { generateAIExperience } from "../../services/resumeService";

export default function ExperienceSection({
  resumeData,
  setResumeData,
}) {
  const [loadingIndex, setLoadingIndex] = useState(null);

  // Always make sure experience is an array
  const experiences = Array.isArray(resumeData.experience)
    ? resumeData.experience
    : [];

  const inputClass =
    "w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none focus:border-blue-500";

  // ==========================
  // Add Experience
  // ==========================
  const addExperience = () => {
    setResumeData((prev) => ({
      ...prev,

      experience: [
        ...(Array.isArray(prev.experience)
          ? prev.experience
          : []),

        {
          company: "",
          role: "",
          duration: "",
          description: "",
        },
      ],
    }));
  };

  // ==========================
  // Remove Experience
  // ==========================
  const removeExperience = (index) => {
    setResumeData((prev) => ({
      ...prev,

      experience: Array.isArray(prev.experience)
        ? prev.experience.filter((_, i) => i !== index)
        : [],
    }));
  };

  // ==========================
  // Update Experience
  // ==========================
  const handleChange = (index, field, value) => {
    const updated = experiences.map((item, i) =>
      i === index
        ? {
            ...item,
            [field]: value,
          }
        : item
    );

    setResumeData((prev) => ({
      ...prev,
      experience: updated,
    }));
  };

  // ==========================
  // AI Experience Generator
  // ==========================
  const handleGenerateAI = async (index) => {
    try {
      const exp = experiences[index];

      if (!exp) {
        toast.error("Experience entry not found.");
        return;
      }

      if (!exp.role?.trim()) {
        toast.error("Please enter a job role first.");
        return;
      }

      setLoadingIndex(index);

      const result = await generateAIExperience({
        company: exp.company || "",
        role: exp.role,
        duration: exp.duration || "",
      });

      if (result.success) {
        handleChange(
          index,
          "description",
          result.experience || ""
        );

        toast.success("AI Experience Generated");
      } else {
        toast.error(
          result.message ||
            "Failed to generate experience."
        );
      }
    } catch (error) {
      console.error("AI Experience Error:", error);

      toast.error("Failed to generate experience.");
    } finally {
      setLoadingIndex(null);
    }
  };

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-white">
          Experience
        </h2>

        <button
          type="button"
          onClick={addExperience}
          className="flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2 font-semibold text-white transition hover:bg-green-700"
        >
          <Plus size={18} />
          Add
        </button>
      </div>

      {/* Empty State */}
      {experiences.length === 0 && (
        <p className="text-slate-400">
          No experience added.
        </p>
      )}

      {/* Experience List */}
      {experiences.map((exp, index) => (
        <div
          key={index}
          className="space-y-4 rounded-2xl border border-slate-700 bg-slate-900 p-5"
        >

          {/* Experience Header */}
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-white">
              Experience #{index + 1}
            </h3>

            <button
              type="button"
              onClick={() => removeExperience(index)}
              className="text-red-500 transition hover:text-red-600"
              aria-label={`Remove experience ${index + 1}`}
            >
              <Trash2 size={20} />
            </button>
          </div>

          {/* Company */}
          <input
            type="text"
            className={inputClass}
            placeholder="Company Name"
            value={exp.company || ""}
            onChange={(e) =>
              handleChange(
                index,
                "company",
                e.target.value
              )
            }
          />

          {/* Role */}
          <input
            type="text"
            className={inputClass}
            placeholder="Job Role"
            value={exp.role || ""}
            onChange={(e) =>
              handleChange(
                index,
                "role",
                e.target.value
              )
            }
          />

          {/* Duration */}
          <input
            type="text"
            className={inputClass}
            placeholder="Duration (e.g. Jan 2023 - Dec 2024)"
            value={exp.duration || ""}
            onChange={(e) =>
              handleChange(
                index,
                "duration",
                e.target.value
              )
            }
          />

          {/* AI Generator */}
          <button
            type="button"
            onClick={() => handleGenerateAI(index)}
            disabled={loadingIndex === index}
            className="flex items-center gap-2 rounded-xl bg-purple-600 px-4 py-2 font-semibold text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Sparkles size={18} />

            {loadingIndex === index
              ? "Generating..."
              : "AI Generate Experience"}
          </button>

          {/* Description */}
          <textarea
            rows={8}
            className={inputClass}
            placeholder="Professional experience..."
            value={exp.description || ""}
            onChange={(e) =>
              handleChange(
                index,
                "description",
                e.target.value
              )
            }
          />

        </div>
      ))}

    </div>
  );
}