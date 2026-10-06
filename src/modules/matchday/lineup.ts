import { formationSlots, slotPositions, type Formation } from "./formations";

export interface LineupPlayer {
  id: string;
  position: string;
}

/** Greedy auto-assignment of starters to formation slots: position fit first, then fill what is left. */
export function assignToSlots(formation: Formation, starters: LineupPlayer[], preferred: Record<string, string> = {}): Record<string, string | null> {
  const slots = formationSlots(formation);
  const result: Record<string, string | null> = Object.fromEntries(slots.map((s) => [s.id, null]));
  const used = new Set<string>();

  // Keep manual assignments that are still valid.
  for (const s of slots) {
    const pid = preferred[s.id];
    if (pid && starters.some((p) => p.id === pid) && !used.has(pid)) {
      result[s.id] = pid;
      used.add(pid);
    }
  }
  for (const s of slots) {
    if (result[s.id]) continue;
    const fit = starters.find((p) => !used.has(p.id) && slotPositions(s.role).includes(p.position));
    if (fit) {
      result[s.id] = fit.id;
      used.add(fit.id);
    }
  }
  for (const s of slots) {
    if (result[s.id]) continue;
    const any = starters.find((p) => !used.has(p.id));
    if (any) {
      result[s.id] = any.id;
      used.add(any.id);
    }
  }
  return result;
}

/** Best-fit XI suggestion from the available pool (never injured/suspended). */
export function suggestStarters(formation: Formation, pool: LineupPlayer[]): string[] {
  const picked: string[] = [];
  for (const s of formationSlots(formation)) {
    const fit = pool.find((p) => !picked.includes(p.id) && slotPositions(s.role).includes(p.position));
    if (fit) picked.push(fit.id);
  }
  for (const p of pool) {
    if (picked.length >= 11) break;
    if (!picked.includes(p.id)) picked.push(p.id);
  }
  return picked.slice(0, 11);
}
