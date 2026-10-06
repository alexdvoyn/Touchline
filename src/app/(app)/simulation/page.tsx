import Link from "next/link";
import { Card, CardHeader, PageHeader } from "@/components/ui/card";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/utils";
import { requirePermission } from "@/modules/auth/session";
import { getTeamContext } from "@/modules/teams/context";

export default async function SimulationIndex() {
  const auth = await requirePermission("session.view");
  const { team } = await getTeamContext(auth);
  const sessions = await db.trainingSession.findMany({
    where: { teamId: team.id }, orderBy: [{ scheduledAt: "desc" }, { createdAt: "desc" }], include: { _count: { select: { scenes: true } } },
  });
  return (
    <>
      <PageHeader title="Simulation Studio" description="Pick a session to build or review its 2D drill animation." />
      <Card>
        <CardHeader title="Sessions" />
        <ul className="divide-y divide-slate-100">
          {sessions.map((s) => (
            <li key={s.id} className="flex items-center justify-between px-5 py-3">
              <div>
                <Link className="font-medium hover:text-brand-700" href={`/simulation/${s.id}`}>{s.title}</Link>
                <p className="text-xs text-slate-500">{formatDateTime(s.scheduledAt)} · {s._count.scenes} scene(s)</p>
              </div>
              <Link className="text-sm text-brand-700" href={`/simulation/${s.id}`}>Open studio →</Link>
            </li>
          ))}
          {!sessions.length && <li className="px-5 py-6 text-sm text-slate-500">Create a session first.</li>}
        </ul>
      </Card>
    </>
  );
}
