import { describe, expect, it } from "vitest";
import { buildCurrentSeasonWindow, slugifyClubName } from "@/modules/auth/onboarding";

describe("auth onboarding helpers", () => {
  it("slugifies club names for self-serve signup", () => {
    expect(slugifyClubName("  St. John's AFC  ")).toBe("st-johns-afc");
    expect(slugifyClubName("###")).toBe("club");
  });

  it("creates the active season window for an autumn-start football season", () => {
    const autumn = buildCurrentSeasonWindow(new Date("2026-10-07T12:00:00Z"));
    expect(autumn).toMatchObject({
      name: "2026/27",
      startsOn: new Date("2026-08-01T00:00:00.000Z"),
      endsOn: new Date("2027-05-31T00:00:00.000Z"),
    });

    const spring = buildCurrentSeasonWindow(new Date("2026-02-14T12:00:00Z"));
    expect(spring.name).toBe("2025/26");
    expect(spring.startsOn).toEqual(new Date("2025-08-01T00:00:00.000Z"));
    expect(spring.endsOn).toEqual(new Date("2026-05-31T00:00:00.000Z"));
  });
});
