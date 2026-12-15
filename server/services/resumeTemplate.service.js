const templates = [
  {
    id: "modern",
    name: "Modern",
    description: "Clean and professional design.",
    preview: "/templates/modern.png",
  },
  {
    id: "professional",
    name: "Professional",
    description: "Best for corporate jobs.",
    preview: "/templates/professional.png",
  },
  {
    id: "developer",
    name: "Developer",
    description: "Designed for software developers.",
    preview: "/templates/developer.png",
  },
  {
    id: "minimal",
    name: "Minimal",
    description: "Simple ATS-friendly layout.",
    preview: "/templates/minimal.png",
  },
  {
    id: "creative",
    name: "Creative",
    description: "Colorful design for creative roles.",
    preview: "/templates/creative.png",
  },
  {
    id: "executive",
    name: "Executive",
    description: "Elegant layout for senior professionals.",
    preview: "/templates/executive.png",
  },
];

export const getResumeTemplates = () => templates;