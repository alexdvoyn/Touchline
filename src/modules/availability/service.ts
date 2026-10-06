import type { EventKind } from "@prisma/client";
import { db } from "@/lib/db";

/** Creates (or updates) the availability request for an event and seeds PENDING responses for the whole team. */
export async function ensureRequest(input: {
  teamId: string; kind: EventKind; title: string; eventDate: Date; dueAt?: Date | null; sessionId?: string; fixtureId?: string;
}) {
  const existing = input.sessionId
    ? await db.availabilityRequest.findUnique({ where: { sessionId: input.sessionId } })
    : input.fixtureId
      ? await db.availabilityRequest.findUnique({ where: { fixtureId: input.fixtureId } })
      : null;
  if (existing) {
    return db.availabilityRequest.update({ where: { id: existing.id }, data: { title: input.title, eventDate: input.eventDate } });
  }
  const players = await db.player.findMany({ where: { teamId: input.teamId }, select: { id: true } });
  return db.availabilityRequest.create({
    data: {
      teamId: input.teamId, kind: input.kind, title: input.title, eventDate: input.eventDate, dueAt: input.dueAt ?? null,
      sessionId: input.sessionId, fixtureId: input.fixtureId,
      responses: { create: players.map((p) => ({ playerId: p.id })) },
    },
  });
}
