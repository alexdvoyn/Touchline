import { describe, expect, it } from "vitest";
import { can } from "@/modules/auth/rbac";
import { FORMATIONS, formationSlots } from "@/modules/matchday/formations";
import { assignToSlots, suggestStarters } from "@/modules/matchday/lineup";

describe("rbac", () => {
  it("lets players only respond to availability", () => {
    expect(can("PLAYER", "availability.respond")).toBe(true);
    expect(can("PLAYER", "matchday.manage")).toBe(false);
  });
  it("lets head coach manage matchday but not assistant", () => {
    expect(can("HEAD_COACH", "matchday.manage")).toBe(true);
    expect(can("ASSISTANT_COACH", "matchday.manage")).toBe(false);
  });
});

describe("lineup", () => {
  it.each([...FORMATIONS])("fills every slot for %s", (f) => {
    const slots = formationSlots(f as never);
    expect(slots).toHaveLength(11);
    const pool = Array.from({ length: 14 }, (_, i) => ({ id: `p${i}`, position: "CM" }));
    const starters = suggestStarters(f as never, pool);
    expect(starters).toHaveLength(11);
    const assigned = assignToSlots(f as never, starters.map((id) => ({ id, position: "CM" })));
    expect(Object.values(assigned).filter(Boolean)).toHaveLength(11);
  });
});
