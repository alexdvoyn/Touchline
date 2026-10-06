import { BarChart3, CalendarCheck, ClipboardList, LayoutDashboard, PenTool, Settings, Swords, Users, type LucideIcon } from "lucide-react";
import type { Permission } from "@/modules/auth/rbac";

export interface NavItem { href: string; label: string; icon: LucideIcon; permission: Permission }

export const NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, permission: "squad.view" },
  { href: "/squad", label: "Squad", icon: Users, permission: "squad.view" },
  { href: "/availability", label: "Availability", icon: CalendarCheck, permission: "squad.view" },
  { href: "/sessions", label: "Sessions", icon: ClipboardList, permission: "session.view" },
  { href: "/simulation", label: "Simulation Studio", icon: PenTool, permission: "session.view" },
  { href: "/matchday", label: "Matchday", icon: Swords, permission: "matchday.view" },
  { href: "/reports", label: "Reports", icon: BarChart3, permission: "reports.view" },
  { href: "/settings", label: "Settings", icon: Settings, permission: "squad.view" },
];
