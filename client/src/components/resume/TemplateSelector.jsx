const templates = [
  {
    id: "modern",
    name: "Modern",
    color: "bg-blue-600",
  },
  {
    id: "professional",
    name: "Professional",
    color: "bg-green-600",
  },
  {
    id: "minimal",
    name: "Minimal",
    color: "bg-slate-600",
  },
  {
    id: "creative",
    name: "Creative",
    color: "bg-purple-600",
  },
  {
    id: "executive",
    name: "Executive",
    color: "bg-red-600",
  },
];

export default function TemplateSelector({
  resumeData,
  setResumeData,
}) {
  const selectTemplate = (template) => {
    setResumeData((prev) => ({
      ...prev,
      template,
    }));
  };

  return (
    <div>
      <h2 className="mb-5 text-2xl font-bold text-white">
        Resume Template
      </h2>

      <div className="grid grid-cols-2 gap-4">
        {templates.map((template) => (
          <button
            key={template.id}
            onClick={() => selectTemplate(template.id)}
            className={`rounded-xl border p-4 transition-all ${
              resumeData.template === template.id
                ? "border-blue-500 bg-slate-800"
                : "border-slate-700 bg-slate-900 hover:border-slate-500"
            }`}
          >
            <div
              className={`mb-3 h-20 rounded-lg ${template.color}`}
            />

            <h3 className="font-semibold text-white">
              {template.name}
            </h3>
          </button>
        ))}
      </div>
    </div>
  );
}