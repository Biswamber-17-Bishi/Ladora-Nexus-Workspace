import { fieldClass, fieldAreaClass } from "../../styles/fieldClasses";
import { Plus, Trash2, Sparkles } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { generateAIExperience } from "../../services/resumeService";
import Button from "../ui/Button";

export default function ExperienceSection({
  resumeData,
  setResumeData,
}) {
  const [loadingIndex, setLoadingIndex] = useState(null);

  // Always make sure experience is an array
  const experiences = Array.isArray(resumeData.experience)
    ? resumeData.experience
    : [];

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
        <h2 className="text-xl font-semibold text-ink">
          Experience
        </h2>

        <Button
          plain
          size="sm"
          type="button"
          onClick={addExperience}
          leftIcon={<Plus size={18} />}
        >
          Add
        </Button>
      </div>

      {/* Empty State */}
      {experiences.length === 0 && (
        <p className="text-muted">
          No experience added.
        </p>
      )}

      {/* Experience List */}
      {experiences.map((exp, index) => (
        <div
          key={index}
          className="space-y-4 rounded-xl border border-line bg-surface-2 p-5"
        >

          {/* Experience Header */}
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-ink">
              Experience #{index + 1}
            </h3>

            <Button
              plain
              size="icon"
              variant="dangerGhost"
              type="button"
              onClick={() => removeExperience(index)}
              aria-label={`Remove experience ${index + 1}`}
            >
              <Trash2 size={20} />
            </Button>
          </div>

          {/* Company */}
          <input
            type="text"
            className={fieldClass}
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
            className={fieldClass}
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
            className={fieldClass}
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
          <Button
            plain
            size="sm"
            type="button"
            onClick={() => handleGenerateAI(index)}
            disabled={loadingIndex === index}
            leftIcon={<Sparkles size={18} />}
          >
            {loadingIndex === index
              ? "Generating..."
              : "AI Generate Experience"}
          </Button>

          {/* Description */}
          <textarea
            rows={8}
            className={fieldAreaClass}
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