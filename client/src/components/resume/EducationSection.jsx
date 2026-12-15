import { fieldClass } from "../../styles/fieldClasses";
import { Plus, Trash2 } from "lucide-react";
import Button from "../ui/Button";

export default function EducationSection({
  resumeData,
  setResumeData,
}) {
  const addEducation = () => {
    setResumeData((prev) => ({
      ...prev,
      education: [
        ...prev.education,
        {
          degree: "",
          institute: "",
          year: "",
          cgpa: "",
        },
      ],
    }));
  };

  const removeEducation = (index) => {
    setResumeData((prev) => ({
      ...prev,
      education: prev.education.filter((_, i) => i !== index),
    }));
  };

  const handleChange = (index, field, value) => {
    const updated = [...resumeData.education];

    updated[index][field] = value;

    setResumeData((prev) => ({
      ...prev,
      education: updated,
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-ink">
          Education
        </h2>

        <Button
          plain
          size="sm"
          onClick={addEducation}
          leftIcon={<Plus size={18} />}
        >
          Add
        </Button>
      </div>

      {resumeData.education.length === 0 && (
        <p className="text-muted">
          No education added.
        </p>
      )}

      {resumeData.education.map((edu, index) => (
        <div
          key={index}
          className="space-y-4 rounded-xl border border-line bg-surface-2 p-5"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-ink">
              Education #{index + 1}
            </h3>

            <Button
              plain
              size="icon"
              variant="dangerGhost"
              onClick={() => removeEducation(index)}
              aria-label={`Remove education ${index + 1}`}
            >
              <Trash2 size={20} />
            </Button>
          </div>

          <input
            className={fieldClass}
            placeholder="Degree"
            value={edu.degree}
            onChange={(e) =>
              handleChange(index, "degree", e.target.value)
            }
          />

          <input
            className={fieldClass}
            placeholder="College / University"
            value={edu.institute}
            onChange={(e) =>
              handleChange(index, "institute", e.target.value)
            }
          />

          <div className="grid grid-cols-2 gap-4">
            <input
              className={fieldClass}
              placeholder="Passing Year"
              value={edu.year}
              onChange={(e) =>
                handleChange(index, "year", e.target.value)
              }
            />

            <input
              className={fieldClass}
              placeholder="CGPA / Percentage"
              value={edu.cgpa}
              onChange={(e) =>
                handleChange(index, "cgpa", e.target.value)
              }
            />
          </div>
        </div>
      ))}
    </div>
  );
}