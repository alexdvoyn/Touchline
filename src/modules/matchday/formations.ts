export const FORMATIONS = ["4-3-3", "4-2-3-1", "4-4-2", "3-5-2", "5-3-2"] as const;
export type Formation = (typeof FORMATIONS)[number];

export interface Slot {
  id: string;
  role: string;
  x: number;
  y: number;
}

// Pitch is horizontal: own goal on the left, attacking to the right (matches the simulation pitch).
const LAYOUT: Record<Formation, { x: number; roles: string[] }[]> = {
  "4-3-3": [
    { x: 6, roles: ["GK"] },
    { x: 24, roles: ["LB", "LCB", "RCB", "RB"] },
    { x: 46, roles: ["LCM", "CM", "RCM"] },
    { x: 74, roles: ["LW", "ST", "RW"] },
  ],
  "4-2-3-1": [
    { x: 6, roles: ["GK"] },
    { x: 24, roles: ["LB", "LCB", "RCB", "RB"] },
    { x: 40, roles: ["LDM", "RDM"] },
    { x: 60, roles: ["LAM", "CAM", "RAM"] },
    { x: 80, roles: ["ST"] },
  ],
  "4-4-2": [
    { x: 6, roles: ["GK"] },
    { x: 24, roles: ["LB", "LCB", "RCB", "RB"] },
    { x: 50, roles: ["LM", "LCM", "RCM", "RM"] },
    { x: 76, roles: ["LST", "RST"] },
  ],
  "3-5-2": [
    { x: 6, roles: ["GK"] },
    { x: 24, roles: ["LCB", "CB", "RCB"] },
    { x: 48, roles: ["LWB", "LCM", "CM", "RCM", "RWB"] },
    { x: 76, roles: ["LST", "RST"] },
  ],
  "5-3-2": [
    { x: 6, roles: ["GK"] },
    { x: 24, roles: ["LWB", "LCB", "CB", "RCB", "RWB"] },
    { x: 48, roles: ["LCM", "CM", "RCM"] },
    { x: 76, roles: ["LST", "RST"] },
  ],
};

export function formationSlots(formation: Formation): Slot[] {
  return LAYOUT[formation].flatMap((line) =>
    line.roles.map((role, i) => ({
      id: role,
      role,
      x: line.x,
      y: line.roles.length === 1 ? 50 : 14 + (72 / (line.roles.length - 1)) * i,
    })),
  );
}

/** Which positions suit each slot, used to auto-suggest the XI. */
export function slotPositions(role: string): string[] {
  if (role === "GK") return ["GK"];
  if (/CB/.test(role) || role === "CB") return ["CB"];
  if (role.startsWith("L") && /B$/.test(role)) return ["LB", "LWB"];
  if (role.startsWith("R") && /B$/.test(role)) return ["RB", "RWB"];
  if (/WB/.test(role)) return role.startsWith("L") ? ["LWB", "LB"] : ["RWB", "RB"];
  if (/DM/.test(role)) return ["CDM", "CM"];
  if (/CAM|AM/.test(role)) return ["CAM", "RW", "LW"];
  if (/CM/.test(role)) return ["CM", "CDM", "CAM"];
  if (role === "LM") return ["LM", "LW"];
  if (role === "RM") return ["RM", "RW"];
  if (role === "LW") return ["LW", "LM"];
  if (role === "RW") return ["RW", "RM"];
  if (/ST/.test(role)) return ["ST"];
  return [];
}
