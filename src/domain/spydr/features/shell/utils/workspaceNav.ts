import type { ComponentType } from "react";
import {
  Archive,
  Bookmark,
  CalendarDays,
  FileText,
  FolderKanban,
  GitBranch,
  LayoutDashboard,
  Lightbulb,
  Settings,
} from "lucide-react";

export interface WorkspaceNavItem {
  to?: string;
  icon: ComponentType<{ className?: string }>;
  label: string;
  disabled?: boolean;
}

export const outlookNavItems: WorkspaceNavItem[] = [
  { to: "/calendar", icon: CalendarDays, label: "Calendar" },
];

export const workspaceNavItems: WorkspaceNavItem[] = [
  { to: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { to: "/work", icon: FolderKanban, label: "Work" },
  { to: "/ideas", icon: Lightbulb, label: "Ideas" },
  { to: "/decisions", icon: GitBranch, label: "Decisions" },
  { to: "/notes", icon: FileText, label: "Notes" },
  { to: "/resources", icon: Bookmark, label: "Resources" },
];

export const metaNavItems: WorkspaceNavItem[] = [
  { to: "/settings", icon: Settings, label: "Settings" },
  { icon: Archive, label: "Archived", disabled: true },
];

export const workspaceNavSections: { label: string; items: WorkspaceNavItem[] }[] =
  [
    { label: "Outlooks", items: outlookNavItems },
    { label: "Workspace", items: workspaceNavItems },
    { label: "Meta", items: metaNavItems },
  ];

export interface MobileTab {
  id: string;
  to: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  isActive(pathname: string): boolean;
}

export const mobilePrimaryTabs: MobileTab[] = [
  {
    id: "work",
    to: "/work",
    label: "Work",
    icon: FolderKanban,
    isActive: (pathname) =>
      pathname.startsWith("/work") ||
      pathname.startsWith("/projects") ||
      pathname.startsWith("/project-templates") ||
      pathname.startsWith("/tasks") ||
      pathname.startsWith("/people"),
  },
  {
    id: "notes",
    to: "/notes",
    label: "Notes",
    icon: FileText,
    isActive: (pathname) => pathname.startsWith("/notes"),
  },
];
