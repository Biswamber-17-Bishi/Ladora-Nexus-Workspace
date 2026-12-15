import {
  Bot,
  FileText,
  FileBadge2,
  Languages,
  Image,
  Mail,
  Mic,
  ChartNoAxesCombined,
  Wand2,
} from "lucide-react";

/**
 * Canonical list of the nine supported product modules.
 * Single source of truth for landing, auth, and dashboard surfaces.
 * Titles match the real routes in AppRouter — do not invent modules here.
 */
export const modules = [
  {
    key: "chat",
    icon: Bot,
    title: "AI Chat",
    path: "/dashboard/chat",
    description:
      "Brainstorm, draft, and problem-solve with an assistant that keeps the thread of your work.",
  },
  {
    key: "pdf",
    icon: FileText,
    title: "PDF Intelligence",
    path: "/dashboard/pdf",
    description:
      "Ask questions of your documents and pull out summaries, answers, and key passages.",
  },
  {
    key: "resume",
    icon: FileBadge2,
    title: "Resume Builder",
    path: "/dashboard/resume",
    description:
      "Shape a polished resume with structured sections and AI-assisted wording.",
  },
  {
    key: "translator",
    icon: Languages,
    title: "Translator",
    path: "/dashboard/translator",
    description:
      "Translate text while preserving meaning, tone, and context.",
  },
  {
    key: "image",
    icon: Image,
    title: "Image AI",
    path: "/dashboard/image",
    description:
      "Turn a short description into visuals and creative assets on demand.",
  },
  {
    key: "email",
    icon: Mail,
    title: "Email Generator",
    path: "/dashboard/email",
    description:
      "Draft professional emails and replies in seconds, then refine the tone.",
  },
  {
    key: "voice",
    icon: Mic,
    title: "Voice Assistant",
    path: "/dashboard/voice",
    description:
      "Speak naturally and convert the conversation into usable output.",
  },
  {
    key: "data",
    icon: ChartNoAxesCombined,
    title: "Data Analyzer",
    path: "/dashboard/data-analyzer",
    description:
      "Upload a dataset to chart it, summarize it, and ask questions in plain language.",
  },
  {
    key: "cleaning",
    icon: Wand2,
    title: "Data Cleaning",
    path: "/dashboard/data-cleaning",
    description:
      "Profile, clean, visualize and model datasets with validated tools and a dataset-aware analyst that explains the results.",
  },
];
