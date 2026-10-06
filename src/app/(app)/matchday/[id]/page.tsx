import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui/card";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/utils";
import { can } from "@/modules/auth/rbac";
import { requirePermission } from "@/modules/auth/session";
import { saveMatchday } from "@/modules/matchday/actions";
import { MatchdayManager } from "@/modules/matchday/MatchdayManager";
import { boardSchema, type MatchdayInput } from "@/modules/matchday/schema";
import { BoardPitch } from "@/modules/matchday/BoardPitch";
import { assignToSlots } from "@/modules/matchday/lineup";
import type { Formation } from "@/modules/matchday/formations";

const EMPTY_SP = { penalties: null, cornersLeft: null, cornersRight: null, freeKicksDirect: null, freeKicksWide: null, throwIns: null };

export default async function FixturePage({ params }: { params: Promise<{ id: string }> }) {
  const auth = await requirePermission("matchday.view");
  const { id } = await params;
  const f = await db.fixture.findFirst({
    where: { id, team: { clubId: auth.clubId } },
    include: { squad: true, boards: true, request: { include: { responses: true } }, team: { include: { players: { orderBy: { squadNumber: "asc" } } } } },
  });
  if (!f) notFound();
  const respBy = new Map(f.request?.responses.map((r) => [r.playerId, r.status]));
  const players = f.team.players.map((p) => ({
    id: p.id, firstName: p.firstName, lastName: p.lastName, number: p.squadNumber, position: p.position, status: p.status, response: respBy.get(p.id) ?? ("PENDING" as const),
  }));
  const boards = f.boards.flatMap((b) => {
    const r = boardSchema.safeParse({ plan: b.plan, name: b.name, formation: b.formation, notes: b.notes, scenes: b.scenes, shared: b.shared });
    return r.success ? [r.data] : [];
  });
  const sp = { ...EMPTY_SP, ...((f.setPieces as Partial<typeof EMPTY_SP> | null) ?? {}) };
  const initial: MatchdayInput = {
    preMatchPlan: f.preMatchPlan, tacticalNotes: f.tacticalNotes, captainId: f.captainId, squadShared: f.squadShared, setPieces: sp,
    squad: f.squad.map((s) => ({ playerId: s.playerId, role: s.role, slot: s.slot })), boards,
  };
  const manage = can(auth.role, "matchday.manage");

  const readonlyBoard = !manage ? boards[0] : null;
  const roBoardPlayers = new Map(players.map((p) => [p.id, { id: p.id, label: p.lastName, number: p.number }]));

  return (
    <>
      <PageHeader
        title={`${f.isHome ? "vs" : "@"} ${f.opponent}`}
        description={`${formatDateTime(f.kickoffAt)} · ${f.competition ?? "Friendly"}${f.venue ? ` · ${f.venue}` : ""}`}
        actions={<Link href="/matchday" className="text-sm text-slate-500 hover:underline">← All fixtures</Link>}
      />
      {manage ? (
        <MatchdayManager fixtureId={f.id} players={players} initial={initial} onSave={saveMatchday.bind(null, f.id)} />
      ) : readonlyBoard ? (
        <div className="max-w-3xl">
          <BoardPitch
            scene={readonlyBoard.scenes[0]}
            assignment={assignToSlots(readonlyBoard.formation as Formation, f.squad.filter((s) => s.role === "STARTER").map((s) => ({ id: s.playerId, position: players.find((p) => p.id === s.playerId)?.position ?? "" })))}
            players={roBoardPlayers}
          />
        </div>
      ) : (
        <p className="text-sm text-slate-500">No tactical board yet.</p>
      )}
    </>
  );
}
