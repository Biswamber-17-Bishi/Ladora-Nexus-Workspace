import { fieldClass, fieldAreaClass } from "../../styles/fieldClasses";
import { Plus, Trash2, Sparkles } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { generateAIProject } from "../../services/resumeService";
import Button from "../ui/Button";

export default function ProjectsSection({
  resumeData,
  setResumeData,
}) {
  const [loadingIndex, setLoadingIndex] = useState(null);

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
        <h2 className="text-xl font-semibold text-ink">
          Projects
        </h2>

        <Button
          plain
          size="sm"
          onClick={addProject}
          leftIcon={<Plus size={18} />}
        >
          Add
        </Button>
      </div>

      {resumeData.projects.map((project, index) => (
        <div
          key={index}
          className="space-y-4 rounded-xl border border-line bg-surface-2 p-5"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-ink">
              Project #{index + 1}
            </h3>

            <Button
              plain
              size="icon"
              variant="dangerGhost"
              onClick={() => removeProject(index)}
              aria-label={`Remove project ${index + 1}`}
            >
              <Trash2 size={18} />
            </Button>
          </div>

          <input
            className={fieldClass}
            placeholder="Project Title"
            value={project.title}
            onChange={(e) =>
              handleChange(index, "title", e.target.value)
            }
          />

          <input
            className={fieldClass}
            placeholder="Technologies (React, Node.js, MongoDB...)"
            value={project.technologies}
            onChange={(e) =>
              handleChange(index, "technologies", e.target.value)
            }
          />

          <input
            className={fieldClass}
            placeholder="GitHub URL"
            value={project.github}
            onChange={(e) =>
              handleChange(index, "github", e.target.value)
            }
          />

          <input
            className={fieldClass}
            placeholder="Live Demo URL"
            value={project.live}
            onChange={(e) =>
              handleChange(index, "live", e.target.value)
            }
          />

          <Button
            plain
            size="sm"
            onClick={() => handleGenerateAI(index)}
            disabled={loadingIndex === index}
            leftIcon={<Sparkles size={18} />}
          >
            {loadingIndex === index
              ? "Generating..."
              : "✨ AI Generate Description"}
          </Button>

          <textarea
            rows={7}
            className={fieldAreaClass}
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