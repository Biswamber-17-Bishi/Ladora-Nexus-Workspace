import { Plus, Trash2 } from "lucide-react";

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

  const inputClass =
    "w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none focus:border-blue-500";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-white">
          Education
        </h2>

        <button
          onClick={addEducation}
          className="flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2 font-semibold text-white hover:bg-green-700"
        >
          <Plus size={18} />
          Add
        </button>
      </div>

      {resumeData.education.length === 0 && (
        <p className="text-slate-400">
          No education added.
        </p>
      )}

      {resumeData.education.map((edu, index) => (
        <div
          key={index}
          className="space-y-4 rounded-2xl border border-slate-700 bg-slate-900 p-5"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-white">
              Education #{index + 1}
            </h3>

            <button
              onClick={() => removeEducation(index)}
              className="text-red-500 hover:text-red-600"
            >
              <Trash2 size={20} />
            </button>
          </div>

          <input
            className={inputClass}
            placeholder="Degree"
            value={edu.degree}
            onChange={(e) =>
              handleChange(index, "degree", e.target.value)
            }
          />

          <input
            className={inputClass}
            placeholder="College / University"
            value={edu.institute}
            onChange={(e) =>
              handleChange(index, "institute", e.target.value)
            }
          />

          <div className="grid grid-cols-2 gap-4">
            <input
              className={inputClass}
              placeholder="Passing Year"
              value={edu.year}
              onChange={(e) =>
                handleChange(index, "year", e.target.value)
              }
            />

            <input
              className={inputClass}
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