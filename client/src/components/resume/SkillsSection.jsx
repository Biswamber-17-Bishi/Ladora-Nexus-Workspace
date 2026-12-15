import { fieldClass } from "../../styles/fieldClasses";
import { useState } from "react";
import { Plus, Trash2, Sparkles } from "lucide-react";
import toast from "react-hot-toast";
import { generateAISkills } from "../../services/resumeService";
import Button from "../ui/Button";

export default function SkillsSection({
  resumeData,
  setResumeData,
}) {
  const [skill, setSkill] = useState("");
  const [loading, setLoading] = useState(false);

  const addSkill = () => {
    const value = skill.trim();

    if (!value) return;

    if (resumeData.skills.includes(value)) {
      toast.error("Skill already exists");
      return;
    }

    setResumeData((prev) => ({
      ...prev,
      skills: [...prev.skills, value],
    }));

    setSkill("");
  };

  const removeSkill = (index) => {
    setResumeData((prev) => ({
      ...prev,
      skills: prev.skills.filter((_, i) => i !== index),
    }));
  };

  const handleGenerateSkills = async () => {
    try {
      setLoading(true);

      const result = await generateAISkills({
        jobTitle: resumeData.jobTitle,
        summary: resumeData.summary,
      });

      if (!result.success) {
        toast.error(result.message);
        return;
      }

      const aiSkills = result.skills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      setResumeData((prev) => ({
        ...prev,
        skills: [...new Set([...prev.skills, ...aiSkills])],
      }));

      toast.success("AI Skills Generated");
    } catch (error) {
      console.error(error);
      toast.error("Failed to generate skills.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-ink">
          Skills
        </h2>

        <Button
          plain
          size="sm"
          onClick={handleGenerateSkills}
          disabled={loading}
          leftIcon={<Sparkles size={18} />}
        >
          {loading ? "Generating..." : "AI Suggest Skills"}
        </Button>
      </div>

      <div className="flex gap-3">
        <input
          className={fieldClass}
          placeholder="Enter Skill"
          value={skill}
          onChange={(e) => setSkill(e.target.value)}
          onKeyDown={(e) => {
            if (
              e.key === "Enter" &&
              !e.shiftKey &&
              !e.nativeEvent.isComposing
            ) {
              e.preventDefault();
              addSkill();
            }
          }}
        />

        <Button
          plain
          size="icon"
          onClick={addSkill}
          aria-label="Add skill"
          className="h-11 w-11 shrink-0"
        >
          <Plus size={18} />
        </Button>
      </div>

      <div className="flex flex-wrap gap-3">
        {resumeData.skills.map((item, index) => (
          <div
            key={index}
            className="flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3 py-1.5 text-sm text-ink"
          >
            <span>{item}</span>

            <button
              type="button"
              onClick={() => removeSkill(index)}
              aria-label={`Remove skill ${item}`}
              className="text-muted transition-colors hover:text-red-300"
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}