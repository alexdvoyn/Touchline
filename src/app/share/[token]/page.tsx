import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/utils";
import { parseScenes } from "@/modules/simulation/load";
import { SimulationPlayer } from "@/modules/simulation/SimulationPlayer";

export const dynamic = "force-dynamic";

/** Public, read-only, player-friendly session view. Only available while "Share with players" is enabled. */
export default async function SharedSession({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const s = await db.trainingSession.findUnique({
    where: { shareToken: token },
    include: { scenes: { orderBy: { order: "asc" } }, blocks: { orderBy: { order: "asc" } }, team: { include: { club: true } } },
  });
  if (!s || !s.sharedWithPlayers) notFound();
  const scenes = parseScenes(s.scenes);
  return (
    <div className="mx-auto max-w-2xl space-y-5 p-4 sm:p-6">
      <header>
        <p className="text-xs font-medium uppercase tracking-wide text-brand-700">{s.team.club.name} · {s.team.name}</p>
        <h1 className="mt-1 text-2xl font-semibold">{s.title}</h1>
        <p className="text-sm text-slate-500">{formatDateTime(s.scheduledAt)} · {s.durationMin} min</p>
      </header>
      {s.objective && <p className="rounded-lg bg-white p-4 text-sm shadow-card">{s.objective}</p>}
      {scenes.length > 0 && <SimulationPlayer scenes={scenes} />}
      {s.playerNotes && <section className="rounded-lg bg-white p-4 shadow-card"><h2 className="mb-1 text-sm font-semibold">Notes from the coach</h2><p className="whitespace-pre-line text-sm text-slate-700">{s.playerNotes}</p></section>}
      <section className="rounded-lg bg-white p-4 shadow-card">
        <h2 className="mb-2 text-sm font-semibold">Session plan</h2>
        <ol className="space-y-1 text-sm">{s.blocks.map((b) => <li key={b.id}>{b.durationMin}′ · <strong>{b.name}</strong> <span className="text-slate-500">({b.pitchArea})</span></li>)}</ol>
      </section>
    </div>
  );
}
