import {
  Bot,
  FileText,
  FileBadge2,
  Languages,
  Image,
  Mail,
  Mic,
  ChartNoAxesCombined,
} from "lucide-react";

/**
 * Canonical list of the eight supported product modules.
 * Single source of truth for landing, auth, and dashboard surfaces.
 * Titles match the real routes in AppRouter — do not invent modules here.
 */
export const modules = [
  {
    icon: Bot,
    title: "AI Chat",
    path: "/dashboard/chat",
    description:
      "Brainstorm, draft, and problem-solve with an assistant that keeps the thread of your work.",
  },
  {
    icon: FileText,
    title: "PDF Intelligence",
    path: "/dashboard/pdf",
    description:
      "Ask questions of your documents and pull out summaries, answers, and key passages.",
  },
  {
    icon: FileBadge2,
    title: "Resume Builder",
    path: "/dashboard/resume",
    description:
      "Shape a polished resume with structured sections and AI-assisted wording.",
  },
  {
    icon: Languages,
    title: "Translator",
    path: "/dashboard/translator",
    description:
      "Translate text while preserving meaning, tone, and context.",
  },
  {
    icon: Image,
    title: "Image AI",
    path: "/dashboard/image",
    description:
      "Turn a short description into visuals and creative assets on demand.",
  },
  {
    icon: Mail,
    title: "Email Generator",
    path: "/dashboard/email",
    description:
      "Draft professional emails and replies in seconds, then refine the tone.",
  },
  {
    icon: Mic,
    title: "Voice Assistant",
    path: "/dashboard/voice",
    description:
      "Speak naturally and convert the conversation into usable output.",
  },
  {
    icon: ChartNoAxesCombined,
    title: "Data Analyzer",
    path: "/dashboard/data-analyzer",
    description:
      "Upload a dataset to chart it, summarize it, and ask questions in plain language.",
  },
];
