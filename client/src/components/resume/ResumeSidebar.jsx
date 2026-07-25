const sections = [
  "Personal Information",
  "Professional Summary",
  "Education",
  "Experience",
  "Skills",
  "Projects",
  "Certifications",
];

export default function ResumeSidebar() {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
      <h2 className="mb-6 text-xl font-bold text-white">
        Resume Sections
      </h2>

      <div className="space-y-3">
        {sections.map((section) => (
          <button
            key={section}
            className="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-left text-slate-300 transition hover:border-blue-500 hover:bg-slate-700 hover:text-white"
          >
            {section}
          </button>
        ))}
      </div>
    </div>
  );
}