"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { assertPermission } from "@/modules/auth/session";
import { ensureRequest } from "@/modules/availability/service";
import { getTeamContext } from "@/modules/teams/context";
import { matchdaySchema, type MatchdayInput } from "./schema";

const fixtureSchema = z.object({
  opponent: z.string().trim().min(1).max(80),
  competition: z.string().trim().max(80).optional(),
  kickoffAt: z.coerce.date(),
  venue: z.string().trim().max(80).optional(),
  isHome: z.preprocess((v) => v === "on" || v === "true", z.boolean()),
});

export async function createFixture(formData: FormData) {
  const session = await assertPermission("matchday.manage");
  const input = fixtureSchema.parse(Object.fromEntries(formData));
  const { team, season } = await getTeamContext(session);
  const fixture = await db.fixture.create({
    data: { ...input, competition: input.competition || null, venue: input.venue || null, teamId: team.id, seasonId: season?.id },
  });
  await ensureRequest({
    teamId: team.id, kind: "MATCH", fixtureId: fixture.id, eventDate: fixture.kickoffAt,
    title: `${input.isHome ? "vs" : "@"} ${input.opponent}`,
  });
  revalidatePath("/matchday");
  revalidatePath("/dashboard");
  redirect(`/matchday/${fixture.id}`);
}

export async function saveMatchday(fixtureId: string, payload: MatchdayInput): Promise<{ ok: boolean; error?: string }> {
  const auth = await assertPermission("matchday.manage");
  const parsed = matchdaySchema.safeParse(payload);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid matchday data" };
  const v = parsed.data;
  const fixture = await db.fixture.findFirstOrThrow({ where: { id: fixtureId, team: { clubId: auth.clubId } } });

  const ids = new Set(v.squad.map((s) => s.playerId));
  const valid = await db.player.findMany({ where: { teamId: fixture.teamId, id: { in: [...ids] } }, select: { id: true, status: true } });
  if (valid.length !== ids.size) return { ok: false, error: "Squad contains players outside this team." };
  const blocked = valid.find((p) => ["INJURED", "SUSPENDED"].includes(p.status) && v.squad.find((s) => s.playerId === p.id && s.role !== "OUT"));
  if (blocked) return { ok: false, error: "Injured or suspended players cannot be selected." };

  await db.$transaction(async (tx) => {
    await tx.fixture.update({
      where: { id: fixtureId },
      data: { preMatchPlan: v.preMatchPlan, tacticalNotes: v.tacticalNotes, captainId: v.captainId, squadShared: v.squadShared, setPieces: v.setPieces },
    });
    await tx.matchdaySquadEntry.deleteMany({ where: { fixtureId } });
    await tx.matchdaySquadEntry.createMany({ data: v.squad.map((s) => ({ ...s, fixtureId })) });
    await tx.tacticalBoard.deleteMany({ where: { fixtureId, plan: { notIn: v.boards.map((b) => b.plan) } } });
    for (const b of v.boards) {
      await tx.tacticalBoard.upsert({
        where: { fixtureId_plan: { fixtureId, plan: b.plan } },
        create: { fixtureId, plan: b.plan, name: b.name, formation: b.formation, notes: b.notes, scenes: b.scenes, shared: b.shared },
        update: { name: b.name, formation: b.formation, notes: b.notes, scenes: b.scenes, shared: b.shared },
      });
    }
  });
  for (const p of ["/matchday", `/matchday/${fixtureId}`, "/dashboard", "/reports", "/player"]) revalidatePath(p);
  return { ok: true };
}
