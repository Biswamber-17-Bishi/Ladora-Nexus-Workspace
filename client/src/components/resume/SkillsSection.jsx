import { useState } from "react";
import { Plus, Trash2, Sparkles } from "lucide-react";
import toast from "react-hot-toast";
import { generateAISkills } from "../../services/resumeService";

export default function SkillsSection({
  resumeData,
  setResumeData,
}) {
  const [skill, setSkill] = useState("");
  const [loading, setLoading] = useState(false);

  const inputClass =
    "w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none focus:border-blue-500";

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
        <h2 className="text-2xl font-bold text-white">
          Skills
        </h2>

        <button
          onClick={handleGenerateSkills}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl bg-purple-600 px-4 py-2 font-semibold text-white hover:bg-purple-700 disabled:opacity-50"
        >
          <Sparkles size={18} />

          {loading ? "Generating..." : "✨ AI Suggest Skills"}
        </button>
      </div>

      <div className="flex gap-3">
        <input
          className={inputClass}
          placeholder="Enter Skill"
          value={skill}
          onChange={(e) => setSkill(e.target.value)}
        />

        <button
          onClick={addSkill}
          className="rounded-xl bg-green-600 px-5 text-white hover:bg-green-700"
        >
          <Plus size={18} />
        </button>
      </div>

      <div className="flex flex-wrap gap-3">
        {resumeData.skills.map((item, index) => (
          <div
            key={index}
            className="flex items-center gap-2 rounded-full bg-blue-600 px-4 py-2 text-white"
          >
            <span>{item}</span>

            <button
              onClick={() => removeSkill(index)}
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}