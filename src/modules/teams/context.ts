import { cache } from "react";
import { db } from "@/lib/db";
import type { SessionPayload } from "@/modules/auth/token";

/** Resolves the club, active team and current season for the signed-in user. */
export const getTeamContext = cache(async (session: SessionPayload) => {
  const club = await db.club.findUniqueOrThrow({ where: { id: session.clubId } });
  const team = session.teamId
    ? await db.team.findUniqueOrThrow({ where: { id: session.teamId } })
    : await db.team.findFirstOrThrow({ where: { clubId: session.clubId }, orderBy: { createdAt: "asc" } });
  const season = await db.season.findFirst({ where: { clubId: club.id, isCurrent: true } });
  return { club, team, season };
});
