import { Plus, Trash2, Sparkles } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { generateAIProject } from "../../services/resumeService";

export default function ProjectsSection({
  resumeData,
  setResumeData,
}) {
  const [loadingIndex, setLoadingIndex] = useState(null);

  const inputClass =
    "w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none focus:border-blue-500";

  const addProject = () => {
    setResumeData((prev) => ({
      ...prev,
      projects: [
        ...prev.projects,
        {
          title: "",
          technologies: "",
          github: "",
          live: "",
          description: "",
        },
      ],
    }));
  };

  const removeProject = (index) => {
    setResumeData((prev) => ({
      ...prev,
      projects: prev.projects.filter((_, i) => i !== index),
    }));
  };

  const handleChange = (index, field, value) => {
    const updated = [...resumeData.projects];
    updated[index][field] = value;

    setResumeData((prev) => ({
      ...prev,
      projects: updated,
    }));
  };

  const handleGenerateAI = async (index) => {
    try {
      setLoadingIndex(index);

      const project = resumeData.projects[index];

      if (!project.title.trim()) {
        toast.error("Project title is required.");
        return;
      }

      const result = await generateAIProject({
        title: project.title,
        technologies: project.technologies,
      });

      if (result.success) {
        handleChange(index, "description", result.description);
        toast.success("Project description generated");
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      console.error(error);
      toast.error("Failed to generate project description.");
    } finally {
      setLoadingIndex(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-white">
          Projects
        </h2>

        <button
          onClick={addProject}
          className="flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2 text-white hover:bg-green-700"
        >
          <Plus size={18} />
          Add
        </button>
      </div>

      {resumeData.projects.map((project, index) => (
        <div
          key={index}
          className="space-y-4 rounded-2xl border border-slate-700 bg-slate-900 p-5"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-white">
              Project #{index + 1}
            </h3>

            <button
              onClick={() => removeProject(index)}
              className="text-red-500"
            >
              <Trash2 size={18} />
            </button>
          </div>

          <input
            className={inputClass}
            placeholder="Project Title"
            value={project.title}
            onChange={(e) =>
              handleChange(index, "title", e.target.value)
            }
          />

          <input
            className={inputClass}
            placeholder="Technologies (React, Node.js, MongoDB...)"
            value={project.technologies}
            onChange={(e) =>
              handleChange(index, "technologies", e.target.value)
            }
          />

          <input
            className={inputClass}
            placeholder="GitHub URL"
            value={project.github}
            onChange={(e) =>
              handleChange(index, "github", e.target.value)
            }
          />

          <input
            className={inputClass}
            placeholder="Live Demo URL"
            value={project.live}
            onChange={(e) =>
              handleChange(index, "live", e.target.value)
            }
          />

          <button
            onClick={() => handleGenerateAI(index)}
            disabled={loadingIndex === index}
            className="flex items-center gap-2 rounded-xl bg-purple-600 px-4 py-2 text-white hover:bg-purple-700 disabled:opacity-50"
          >
            <Sparkles size={18} />

            {loadingIndex === index
              ? "Generating..."
              : "✨ AI Generate Description"}
          </button>

          <textarea
            rows={7}
            className={inputClass}
            placeholder="Project Description"
            value={project.description}
            onChange={(e) =>
              handleChange(index, "description", e.target.value)
            }
          />
        </div>
      ))}
    </div>
  );
}