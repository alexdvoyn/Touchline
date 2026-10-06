import Link from "next/link";
import { notFound } from "next/navigation";
import { Button, LinkButton } from "@/components/ui/button";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/card";
import { db } from "@/lib/db";
import { toInputDateTime } from "@/lib/utils";
import { can } from "@/modules/auth/rbac";
import { requirePermission } from "@/modules/auth/session";
import { deleteSession, duplicateSession } from "@/modules/sessions/actions";
import { SessionEditor } from "@/modules/sessions/SessionEditor";
import { SimulationPlayer } from "@/modules/simulation/SimulationPlayer";
import { parseScenes } from "@/modules/simulation/load";

export default async function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  const auth = await requirePermission("session.view");
  const { id } = await params;
  const s = await db.trainingSession.findFirst({
    where: { id, team: { clubId: auth.clubId } },
    include: { blocks: { orderBy: { order: "asc" } }, scenes: { orderBy: { order: "asc" } } },
  });
  if (!s) notFound();
  const scenes = parseScenes(s.scenes);
  const manage = can(auth.role, "session.manage");

  const initial = {
    title: s.title, objective: s.objective, levelTag: s.levelTag, scheduledAt: s.scheduledAt ? toInputDateTime(s.scheduledAt) : null,
    durationMin: s.durationMin, status: s.status, isTemplate: s.isTemplate, sharedWithPlayers: s.sharedWithPlayers,
    tags: s.tags, equipment: s.equipment, coachingPoints: s.coachingPoints, playerNotes: s.playerNotes, staffNotes: s.staffNotes,
    blocks: s.blocks.map((b) => ({
      name: b.name, phase: b.phase, objective: b.objective, description: b.description, durationMin: b.durationMin,
      intensity: b.intensity, pitchArea: b.pitchArea, playerCount: b.playerCount, equipment: b.equipment,
      coachingPoints: b.coachingPoints, transitionNote: b.transitionNote,
    })),
  };

  return (
    <>
      <PageHeader
        title={s.title}
        description={s.objective || "Training session"}
        actions={
          <>
            <Link href="/sessions" className="text-sm text-slate-500 hover:underline">← All sessions</Link>
            <LinkButton href={`/simulation/${s.id}`} variant="outline">Open simulation studio</LinkButton>
            {manage && (
              <>
                <form action={duplicateSession}><input type="hidden" name="sessionId" value={s.id} /><Button variant="outline" type="submit">Duplicate</Button></form>
                <form action={deleteSession}><input type="hidden" name="sessionId" value={s.id} /><Button variant="danger" type="submit">Delete</Button></form>
              </>
            )}
          </>
        }
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
        <div>
          {manage ? (
            <SessionEditor id={s.id} initial={initial} />
          ) : (
            <Card><CardBody className="space-y-2 text-sm"><p>{s.objective}</p>{s.blocks.map((b) => <p key={b.id}><strong>{b.name}</strong> · {b.durationMin} min · {b.intensity.toLowerCase()}</p>)}</CardBody></Card>
          )}
        </div>
        <div className="space-y-4">
          <Card>
            <CardHeader title="Simulation preview" description={`${scenes.length} scene(s)`} />
            <CardBody>
              {scenes.length ? <SimulationPlayer scenes={scenes} compact /> : <p className="text-sm text-slate-500">No simulation yet. Open the studio to build one.</p>}
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Player view" />
            <CardBody className="space-y-2 text-sm">
              <p className="text-slate-500">Players see the schedule, notes and simulation when “Share with players” is on.</p>
              <Link className="text-brand-700 underline" href={`/share/${s.shareToken}`} target="_blank">Open shareable player view</Link>
            </CardBody>
          </Card>
        </div>
      </div>
    </>
  );
}
