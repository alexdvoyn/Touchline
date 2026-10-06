import type { Role } from "@prisma/client";

export type Permission =
  | "squad.view"
  | "squad.manage"
  | "injury.manage"
  | "availability.request"
  | "availability.respond"
  | "session.view"
  | "session.manage"
  | "simulation.edit"
  | "matchday.view"
  | "matchday.manage"
  | "reports.view"
  | "ai.use"
  | "settings.manage";

const STAFF_VIEW: Permission[] = ["squad.view", "session.view", "matchday.view", "reports.view"];
const COACHING: Permission[] = [
  ...STAFF_VIEW, "squad.manage", "injury.manage", "availability.request", "session.manage",
  "simulation.edit", "matchday.manage", "ai.use",
];

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  PLATFORM_ADMIN: [...COACHING, "settings.manage"],
  CLUB_ADMIN: [...COACHING, "settings.manage"],
  HEAD_COACH: COACHING,
  ASSISTANT_COACH: COACHING.filter((p) => p !== "matchday.manage"),
  ANALYST: [...STAFF_VIEW, "simulation.edit", "ai.use"],
  PHYSIO: [...STAFF_VIEW, "injury.manage"],
  PLAYER: ["availability.respond"],
};

export const ROLE_LABELS: Record<Role, string> = {
  PLATFORM_ADMIN: "Platform admin",
  CLUB_ADMIN: "Club admin",
  HEAD_COACH: "Head coach",
  ASSISTANT_COACH: "Assistant coach",
  ANALYST: "Analyst",
  PHYSIO: "Physio",
  PLAYER: "Player",
};

export function can(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function isStaff(role: Role): boolean {
  return role !== "PLAYER";
}
