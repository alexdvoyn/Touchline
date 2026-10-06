"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { assertPermission } from "@/modules/auth/session";
import { getTeamContext } from "@/modules/teams/context";

const optionalDate = z.preprocess((v) => (v ? new Date(String(v)) : null), z.date().nullable());
const optionalText = z.preprocess((v) => (v === "" || v == null ? null : String(v)), z.string().max(2000).nullable());

const statusSchema = z.object({
  playerId: z.string().min(1),
  status: z.enum(["AVAILABLE", "UNAVAILABLE", "INJURED", "SUSPENDED", "DOUBTFUL"]),
  statusNote: optionalText,
  returnDate: optionalDate,
});

function revalidateSquad() {
  for (const p of ["/squad", "/dashboard", "/availability", "/reports", "/matchday"]) revalidatePath(p);
}

export async function updatePlayerStatus(formData: FormData) {
  const session = await assertPermission("injury.manage");
  const input = statusSchema.parse(Object.fromEntries(formData));
  const player = await db.player.findFirstOrThrow({ where: { id: input.playerId, clubId: session.clubId } });

  await db.$transaction(async (tx) => {
    await tx.player.update({
      where: { id: player.id },
      data: {
        status: input.status,
        statusNote: input.status === "AVAILABLE" ? null : input.statusNote,
        returnDate: input.status === "AVAILABLE" ? null : input.returnDate,
      },
    });
    const open = await tx.injury.findFirst({ where: { playerId: player.id, returnedOn: null } });
    if (input.status === "INJURED") {
      if (open) {
        await tx.injury.update({ where: { id: open.id }, data: { expectedReturn: input.returnDate, description: input.statusNote ?? open.description } });
      } else {
        await tx.injury.create({
          data: { playerId: player.id, description: input.statusNote ?? "Injury", startedOn: new Date(), expectedReturn: input.returnDate },
        });
      }
    } else if (open) {
      await tx.injury.update({ where: { id: open.id }, data: { returnedOn: new Date() } });
    }
  });
  revalidateSquad();
}

const playerSchema = z.object({
  firstName: z.string().trim().min(1).max(60),
  lastName: z.string().trim().min(1).max(60),
  squadNumber: z.preprocess((v) => (v === "" || v == null ? null : Number(v)), z.number().int().min(1).max(99).nullable()),
  position: z.enum(["GK", "RB", "CB", "LB", "RWB", "LWB", "CDM", "CM", "CAM", "RM", "LM", "RW", "LW", "ST"]),
  dominantFoot: z.enum(["LEFT", "RIGHT", "BOTH"]),
  email: z.preprocess((v) => (v === "" ? null : v), z.string().email().nullable()),
  phone: optionalText,
});

export async function createPlayer(formData: FormData) {
  const session = await assertPermission("squad.manage");
  const input = playerSchema.parse(Object.fromEntries(formData));
  const { team } = await getTeamContext(session);
  await db.player.create({ data: { ...input, clubId: session.clubId, teamId: team.id } });
  revalidateSquad();
}

const detailsSchema = playerSchema.extend({
  playerId: z.string().min(1),
  fitnessNotes: optionalText,
  coachNotes: optionalText,
});

export async function updatePlayerDetails(formData: FormData) {
  const session = await assertPermission("squad.manage");
  const { playerId, coachNotes, ...rest } = detailsSchema.parse(Object.fromEntries(formData));
  await db.player.findFirstOrThrow({ where: { id: playerId, clubId: session.clubId } });
  await db.player.update({ where: { id: playerId }, data: { ...rest, coachNotes } });
  revalidatePath(`/squad/${playerId}`);
  revalidateSquad();
}

/** Physios may update fitness notes without touching other fields or internal coach notes. */
export async function updateFitnessNotes(formData: FormData) {
  const session = await assertPermission("injury.manage");
  const playerId = z.string().min(1).parse(formData.get("playerId"));
  const fitnessNotes = optionalText.parse(formData.get("fitnessNotes"));
  await db.player.findFirstOrThrow({ where: { id: playerId, clubId: session.clubId } });
  await db.player.update({ where: { id: playerId }, data: { fitnessNotes } });
  revalidatePath(`/squad/${playerId}`);
}

