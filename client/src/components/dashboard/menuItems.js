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
} from "lucide-react";

/**
 * Dashboard sidebar navigation.
 * Order here defines the sidebar order.
 */
export const menuItems = [
  { name: "Dashboard", icon: LayoutDashboard, path: "/dashboard" },
  { name: "AI Chat", icon: Bot, path: "/dashboard/chat" },
  { name: "PDF Intelligence", icon: FileText, path: "/dashboard/pdf" },
  { name: "Resume Builder", icon: FileBadge2, path: "/dashboard/resume" },
  { name: "Translator", icon: Languages, path: "/dashboard/translator" },
  { name: "Image AI", icon: Image, path: "/dashboard/image" },
  { name: "Email Generator", icon: Mail, path: "/dashboard/email" },
  { name: "Voice Assistant", icon: Mic, path: "/dashboard/voice" },
  { name: "Data Analyzer", icon: ChartNoAxesCombined, path: "/dashboard/data-analyzer" },
];
