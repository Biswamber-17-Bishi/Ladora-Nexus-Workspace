import { Check } from "lucide-react";

const templates = [
  {
    id: "modern",
    name: "Modern",
    hint: "Bold headings, blue accents",
    color: "bg-blue-600",
    tint: "from-blue-500/25 to-cyan-400/10",
  },
  {
    id: "professional",
    name: "Professional",
    hint: "Classic, recruiter friendly",
    color: "bg-green-600",
    tint: "from-emerald-500/25 to-teal-400/10",
  },
  {
    id: "minimal",
    name: "Minimal",
    hint: "Clean type, no clutter",
    color: "bg-slate-600",
    tint: "from-slate-400/20 to-slate-200/5",
  },
  {
    id: "creative",
    name: "Creative",
    hint: "Colour-block portfolio",
    color: "bg-purple-600",
    tint: "from-fuchsia-500/25 to-purple-400/10",
  },
  {
    id: "executive",
    name: "Executive",
    hint: "Senior, results first",
    color: "bg-red-600",
    tint: "from-rose-500/25 to-orange-400/10",
  },
];

export default function TemplateSelector({ resumeData, setResumeData }) {
  const selectTemplate = (template) => {
    setResumeData((prev) => ({
      ...prev,
      template,
    }));
  };

  return (
    <div>
      <h2 className="text-lg font-semibold text-ink">Resume template</h2>
      <p className="mt-1 text-sm leading-6 text-muted">
        Pick a starting layout. You can switch anytime — your content stays.
      </p>

      <div className="mt-4 grid grid-cols-2 gap-3">
        {templates.map((template) => {
          const active = resumeData.template === template.id;

          return (
            <button
              key={template.id}
              type="button"
              onClick={() => selectTemplate(template.id)}
              aria-pressed={active}
              className={`group relative overflow-hidden rounded-xl border p-3 text-left transition-[border-color,background-color,transform] duration-200 hover:-translate-y-0.5 motion-reduce:hover:translate-y-0 ${
                active
                  ? "module-ring bg-surface-2"
                  : "border-line bg-surface-1/60 hover:border-muted"
              }`}
            >
              <div
                className={`relative mb-3 h-20 overflow-hidden rounded-lg bg-gradient-to-br ${template.tint}`}
              >
                <div className="absolute inset-x-3 top-3 h-2 rounded bg-white/25" />
                <div className="absolute inset-x-3 top-7 h-1.5 w-2/3 rounded bg-white/15" />
                <div className="absolute inset-x-3 top-10 h-1.5 w-1/2 rounded bg-white/10" />
                <div
                  className={`absolute bottom-2 right-2 h-8 w-8 rounded-md ${template.color} opacity-80`}
                />

                {active && (
                  <span className="module-btn absolute left-2 top-2 flex h-6 w-6 items-center justify-center rounded-full">
                    <Check size={13} aria-hidden="true" />
                  </span>
                )}
              </div>

              <h3 className="text-sm font-semibold text-ink">{template.name}</h3>
              <p className="mt-0.5 text-[11px] leading-4 text-faint">
                {template.hint}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
