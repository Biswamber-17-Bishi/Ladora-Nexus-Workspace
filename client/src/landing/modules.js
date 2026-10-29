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
 * The eight real, supported product modules.
 * Single source of truth for the landing page showcase.
 * (Dashboard has its own copy with route paths — kept separate intentionally.)
 */
export const modules = [
  {
    icon: Bot,
    title: "AI Chat",
    description:
      "Brainstorm, draft, and problem-solve with an assistant that keeps the thread of your work.",
  },
  {
    icon: FileText,
    title: "PDF Intelligence",
    description:
      "Ask questions of your documents and pull out summaries, answers, and key passages.",
  },
  {
    icon: FileBadge2,
    title: "Resume Builder",
    description:
      "Shape a polished resume with structured sections and AI-assisted wording.",
  },
  {
    icon: Languages,
    title: "Translator",
    description:
      "Translate text while preserving meaning, tone, and context.",
  },
  {
    icon: Image,
    title: "Image AI",
    description:
      "Turn a short description into visuals and creative assets on demand.",
  },
  {
    icon: Mail,
    title: "Email Generator",
    description:
      "Draft professional emails and replies in seconds, then refine the tone.",
  },
  {
    icon: Mic,
    title: "Voice Assistant",
    description:
      "Speak naturally and convert the conversation into usable output.",
  },
  {
    icon: ChartNoAxesCombined,
    title: "Data Analyzer",
    description:
      "Upload a dataset to chart it, summarize it, and ask questions in plain language.",
  },
];
