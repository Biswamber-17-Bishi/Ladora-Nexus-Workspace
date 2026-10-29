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
      <h2 className="mb-5 text-xl font-semibold text-ink">
        Resume Template
      </h2>

      <div className="grid grid-cols-2 gap-4">
        {templates.map((template) => (
          <button
            key={template.id}
            onClick={() => selectTemplate(template.id)}
            className={`rounded-xl border p-4 transition-all ${
              resumeData.template === template.id
                ? "border-accent bg-surface-2"
                : "border-line bg-surface-1/60 hover:border-muted"
            }`}
          >
            <div
              className={`mb-3 h-20 rounded-lg ${template.color}`}
            />

            <h3 className="font-semibold text-ink">
              {template.name}
            </h3>
          </button>
        ))}
      </div>
    </div>
  );
}