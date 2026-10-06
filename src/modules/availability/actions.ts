"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { assertPermission, requireSession } from "@/modules/auth/session";
import { can } from "@/modules/auth/rbac";
import { getTeamContext } from "@/modules/teams/context";
import { ensureRequest } from "./service";

const requestSchema = z.object({
  kind: z.enum(["TRAINING", "MATCH"]),
  title: z.string().trim().min(1).max(120),
  eventDate: z.coerce.date(),
  dueAt: z.preprocess((v) => (v ? new Date(String(v)) : null), z.date().nullable()),
});

export async function createAvailabilityRequest(formData: FormData) {
  const session = await assertPermission("availability.request");
  const input = requestSchema.parse(Object.fromEntries(formData));
  const { team } = await getTeamContext(session);
  await ensureRequest({ teamId: team.id, ...input });
  revalidatePath("/availability");
  revalidatePath("/dashboard");
}

const responseSchema = z.object({
  requestId: z.string().min(1),
  playerId: z.string().optional(),
  status: z.enum(["YES", "NO", "MAYBE", "PENDING"]),
  note: z.string().max(300).optional(),
});

/** Players answer for themselves; staff with availability.request can record a response on behalf of a player. */
export async function setResponse(formData: FormData) {
  const session = await requireSession();
  const input = responseSchema.parse(Object.fromEntries(formData));
  let playerId: string;
  if (session.role === "PLAYER") {
    if (!session.playerId) throw new Error("No player profile linked to this account.");
    playerId = session.playerId;
  } else {
    if (!can(session.role, "availability.request")) throw new Error("Forbidden");
    playerId = z.string().min(1).parse(input.playerId);
  }
  const request = await db.availabilityRequest.findFirstOrThrow({ where: { id: input.requestId, team: { clubId: session.clubId } } });
  const player = await db.player.findFirstOrThrow({ where: { id: playerId, teamId: request.teamId } });
  await db.availabilityResponse.upsert({
    where: { requestId_playerId: { requestId: request.id, playerId: player.id } },
    create: { requestId: request.id, playerId: player.id, status: input.status, note: input.note || null, respondedAt: input.status === "PENDING" ? null : new Date() },
    update: { status: input.status, note: input.note || null, respondedAt: input.status === "PENDING" ? null : new Date() },
  });
  for (const p of ["/availability", "/dashboard", "/player", "/reports", "/matchday"]) revalidatePath(p);
}
