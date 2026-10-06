import { Badge, ResponseBadge, StatusBadge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/utils";
import { requirePermission } from "@/modules/auth/session";
import { setResponse } from "@/modules/availability/actions";
import { BoardPitch } from "@/modules/matchday/BoardPitch";
import type { Formation } from "@/modules/matchday/formations";
import { assignToSlots } from "@/modules/matchday/lineup";
import { boardSchema } from "@/modules/matchday/schema";
import { parseScenes } from "@/modules/simulation/load";
import { SimulationPlayer } from "@/modules/simulation/SimulationPlayer";

export default async function PlayerHome() {
  const auth = await requirePermission("availability.respond");
  if (!auth.playerId) return <p className="text-sm text-slate-500">No player profile is linked to your account. Ask your club admin.</p>;
  const now = new Date();
  const player = await db.player.findUniqueOrThrow({ where: { id: auth.playerId }, include: { team: { include: { players: true } } } });
  const [requests, sessions, callups] = await Promise.all([
    db.availabilityRequest.findMany({ where: { teamId: player.teamId, eventDate: { gte: now } }, orderBy: { eventDate: "asc" }, take: 6, include: { responses: { where: { playerId: player.id } } } }),
    db.trainingSession.findMany({
      where: { teamId: player.teamId, sharedWithPlayers: true, isTemplate: false, status: { not: "CANCELLED" }, scheduledAt: { gte: now } },
      orderBy: { scheduledAt: "asc" }, take: 3, include: { scenes: { orderBy: { order: "asc" } }, blocks: { orderBy: { order: "asc" } } },
    }),
    db.matchdaySquadEntry.findMany({
      where: { playerId: player.id, role: { not: "OUT" }, fixture: { squadShared: true, kickoffAt: { gte: now } } },
      include: { fixture: { include: { boards: { where: { shared: true } }, squad: true } } },
    }),
  ]);
  const roster = new Map(player.team.players.map((p) => [p.id, { id: p.id, label: p.lastName, number: p.squadNumber }]));

  return (
    <>
      <div className="flex items-center justify-between">
        <div><h1 className="text-xl font-semibold">Hi {player.firstName}</h1><p className="text-sm text-slate-500">#{player.squadNumber} · {player.position}</p></div>
        <StatusBadge status={player.status} />
      </div>

      <Card>
        <CardHeader title="Confirm availability" />
        <ul className="divide-y divide-slate-100" data-testid="player-requests">
          {requests.map((r) => (
            <li key={r.id} className="space-y-2 px-5 py-3">
              <div className="flex items-start justify-between gap-2">
                <div><p className="font-medium">{r.title}</p><p className="text-xs text-slate-500">{r.kind === "MATCH" ? "Match" : "Training"} · {formatDateTime(r.eventDate)}</p></div>
                <ResponseBadge status={r.responses[0]?.status ?? "PENDING"} />
              </div>
              <form action={setResponse} className="flex gap-2">
                <input type="hidden" name="requestId" value={r.id} />
                {(["YES", "MAYBE", "NO"] as const).map((s) => (
                  <button key={s} name="status" value={s} className="flex-1 rounded-md border border-slate-300 py-2 text-sm font-medium hover:bg-slate-50">{s === "YES" ? "I'm in" : s === "NO" ? "Can't make it" : "Maybe"}</button>
                ))}
              </form>
            </li>
          ))}
          {!requests.length && <li className="px-5 py-4 text-sm text-slate-500">Nothing to confirm right now.</li>}
        </ul>
      </Card>

      {callups.map((c) => {
        const f = c.fixture;
        const board = f.boards[0] ? boardSchema.safeParse({ ...f.boards[0], scenes: f.boards[0].scenes }) : null;
        const starters = f.squad.filter((s) => s.role === "STARTER").map((s) => ({ id: s.playerId, position: player.team.players.find((p) => p.id === s.playerId)?.position ?? "" }));
        return (
          <Card key={c.id}>
            <CardHeader title={`Call-up: ${f.isHome ? "vs" : "@"} ${f.opponent}`} description={formatDateTime(f.kickoffAt)} action={<Badge color={c.role === "STARTER" ? "green" : "blue"}>{c.role === "STARTER" ? "Starting XI" : "Bench"}</Badge>} />
            <CardBody className="space-y-3 text-sm">
              {f.captainId === player.id && <Badge color="amber">You are captain</Badge>}
              {f.preMatchPlan && <div><p className="font-medium">Pre-match plan</p><p className="whitespace-pre-line text-slate-600">{f.preMatchPlan}</p></div>}
              {f.tacticalNotes && <div><p className="font-medium">Coach instructions</p><p className="whitespace-pre-line text-slate-600">{f.tacticalNotes}</p></div>}
              {board?.success && (
                <div>
                  <p className="mb-1 font-medium">{board.data.name} · {board.data.formation}</p>
                  <BoardPitch scene={board.data.scenes[0]} assignment={assignToSlots(board.data.formation as Formation, starters)} players={roster} />
                  {board.data.scenes[0].instruction && <p className="mt-1 text-slate-600">{board.data.scenes[0].instruction}</p>}
                </div>
              )}
            </CardBody>
          </Card>
        );
      })}

      <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Training schedule</h2>
      {sessions.map((s) => (
        <Card key={s.id}>
          <CardHeader title={s.title} description={`${formatDateTime(s.scheduledAt)} · ${s.durationMin} min`} />
          <CardBody className="space-y-3 text-sm">
            {s.objective && <p>{s.objective}</p>}
            {s.playerNotes && <p className="whitespace-pre-line rounded-md bg-slate-50 p-3 text-slate-700"><strong>Coach notes:</strong> {s.playerNotes}</p>}
            {s.scenes.length > 0 && (
              <details>
                <summary className="cursor-pointer font-medium text-brand-700">Preview the session</summary>
                <div className="mt-3"><SimulationPlayer scenes={parseScenes(s.scenes)} compact /></div>
              </details>
            )}
          </CardBody>
        </Card>
      ))}
      {!sessions.length && <p className="text-sm text-slate-500">No sessions shared yet.</p>}
    </>
  );
}
