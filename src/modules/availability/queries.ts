import { db } from "@/lib/db";

/** Squad readiness snapshot used by the dashboard and availability views. */
export async function getReadiness(teamId: string) {
  const now = new Date();
  const weekAhead = new Date(now.getTime() + 7 * 86400_000);
  const [players, requests] = await Promise.all([
    db.player.findMany({ where: { teamId }, orderBy: [{ squadNumber: "asc" }] }),
    db.availabilityRequest.findMany({
      where: { teamId, eventDate: { gte: now, lte: weekAhead } },
      orderBy: { eventDate: "asc" },
      include: { responses: true },
    }),
  ]);
  const count = (s: string) => players.filter((p) => p.status === s).length;
  // A player counts as "pending" once per week if they still owe at least one response.
  const owing = new Set<string>();
  for (const r of requests) {
    const answered = new Set(r.responses.filter((x) => x.status !== "PENDING").map((x) => x.playerId));
    for (const p of players) if (!answered.has(p.id) && p.status !== "INJURED" && p.status !== "SUSPENDED") owing.add(p.id);
  }
  return {
    players,
    requests,
    counts: {
      total: players.length,
      available: count("AVAILABLE"),
      injured: count("INJURED"),
      unavailable: count("UNAVAILABLE"),
      doubtful: count("DOUBTFUL"),
      suspended: count("SUSPENDED"),
      pending: owing.size,
    },
  };
}
