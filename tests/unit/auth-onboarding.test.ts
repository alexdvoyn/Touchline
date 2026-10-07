import { describe, expect, it } from "vitest";
import { SignJWT } from "jose";
import { env } from "@/lib/env";
import { buildCurrentSeasonWindow, slugifyClubName } from "@/modules/auth/onboarding";
import { signSession, verifySession } from "@/modules/auth/token";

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

describe("session tokens", () => {
  it("accepts valid session claims and rejects an invalid role", async () => {
    const session = {
      userId: "user-1",
      name: "Taylor Rivers",
      email: "taylor@example.com",
      role: "CLUB_ADMIN",
      clubId: "club-1",
      teamId: "team-1",
      playerId: null,
    } as const;
    const token = await signSession(session);
    expect(await verifySession(token)).toMatchObject(session);

    const invalidToken = await new SignJWT({ ...session, role: "SUPER_ADMIN" })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt()
      .setExpirationTime("7d")
      .sign(new TextEncoder().encode(env.authSecret()));
    expect(await verifySession(invalidToken)).toBeNull();
  });
});
