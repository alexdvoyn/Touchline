import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui/card";
import { db } from "@/lib/db";
import { can } from "@/modules/auth/rbac";
import { requirePermission } from "@/modules/auth/session";
import { saveScenes } from "@/modules/sessions/actions";
import { parseScenes } from "@/modules/simulation/load";
import { SimulationPlayer } from "@/modules/simulation/SimulationPlayer";
import { SimulationStudio } from "@/modules/simulation/SimulationStudio";

export default async function StudioPage({ params }: { params: Promise<{ id: string }> }) {
  const auth = await requirePermission("session.view");
  const { id } = await params;
  const s = await db.trainingSession.findFirst({
    where: { id, team: { clubId: auth.clubId } },
    include: { scenes: { orderBy: { order: "asc" } } },
  });
  if (!s) notFound();
  const scenes = parseScenes(s.scenes);
  const editable = can(auth.role, "simulation.edit");

  return (
    <>
      <PageHeader
        title={`Simulation: ${s.title}`}
        description="Drag players and equipment, record movement paths and build a scene sequence."
        actions={<Link href={`/sessions/${s.id}`} className="text-sm text-slate-500 hover:underline">← Back to session</Link>}
      />
      {editable ? (
        <SimulationStudio initialScenes={scenes} onSave={saveScenes.bind(null, s.id)} />
      ) : (
        <div className="max-w-3xl"><SimulationPlayer scenes={scenes} /></div>
      )}
    </>
  );
}
