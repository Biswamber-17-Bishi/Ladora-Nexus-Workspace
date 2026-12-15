import {
  LayoutDashboard,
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
 * Dashboard sidebar navigation.
 * Order here defines the sidebar order. `module` maps the row to the same
 * palette used on the module page (see data/moduleThemes.js).
 */
export const menuItems = [
  { name: "Dashboard", icon: LayoutDashboard, path: "/dashboard" },
  { name: "AI Chat", icon: Bot, path: "/dashboard/chat", module: "chat" },
  { name: "PDF Intelligence", icon: FileText, path: "/dashboard/pdf", module: "pdf" },
  { name: "Resume Builder", icon: FileBadge2, path: "/dashboard/resume", module: "resume" },
  { name: "Translator", icon: Languages, path: "/dashboard/translator", module: "translator" },
  { name: "Image AI", icon: Image, path: "/dashboard/image", module: "image" },
  { name: "Email Generator", icon: Mail, path: "/dashboard/email", module: "email" },
  { name: "Voice Assistant", icon: Mic, path: "/dashboard/voice", module: "voice" },
  { name: "Data Analyzer", icon: ChartNoAxesCombined, path: "/dashboard/data-analyzer", module: "data" },
  { name: "Data Cleaning", icon: Wand2, path: "/dashboard/data-cleaning", module: "laddlo" },
];
