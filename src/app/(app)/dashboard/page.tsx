import Link from "next/link";
import { Activity, AlertTriangle, CheckCircle2, Clock, HelpCircle, UserX } from "lucide-react";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/card";
import { LinkButton } from "@/components/ui/button";
import { db } from "@/lib/db";
import { formatDate, formatDateTime } from "@/lib/utils";
import { requirePermission } from "@/modules/auth/session";
import { getReadiness } from "@/modules/availability/queries";
import { ReadinessChart } from "@/modules/reports/ReadinessChart";
import { getTeamContext } from "@/modules/teams/context";

function Stat({ label, value, icon: Icon, tone, testId }: { label: string; value: number; icon: React.ElementType; tone: string; testId: string }) {
  return (
    <Card className="p-5" data-testid={testId}>
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
        <span className={`rounded-md p-1.5 ${tone}`}><Icon size={16} /></span>
      </div>
      <p className="mt-3 text-3xl font-semibold tabular-nums" data-testid={`${testId}-value`}>{value}</p>
    </Card>
  );
}

export default async function DashboardPage() {
  const auth = await requirePermission("squad.view");
  const { team, club, season } = await getTeamContext(auth);
  const { players, counts, requests } = await getReadiness(team.id);
  const [nextSession, nextFixture] = await Promise.all([
    db.trainingSession.findFirst({ where: { teamId: team.id, isTemplate: false, status: { in: ["PLANNED", "DRAFT"] }, scheduledAt: { gte: new Date() } }, orderBy: { scheduledAt: "asc" }, include: { _count: { select: { blocks: true, scenes: true } } } }),
    db.fixture.findFirst({ where: { teamId: team.id, status: "SCHEDULED", kickoffAt: { gte: new Date() } }, orderBy: { kickoffAt: "asc" }, include: { squad: true } }),
  ]);
  const watchlist = players.filter((p) => ["INJURED", "DOUBTFUL", "UNAVAILABLE", "SUSPENDED"].includes(p.status));
  const chart = [
    { name: "Available", value: counts.available, color: "#16a34a" },
    { name: "Doubtful", value: counts.doubtful, color: "#d97706" },
    { name: "Injured", value: counts.injured, color: "#dc2626" },
    { name: "Unavail.", value: counts.unavailable, color: "#64748b" },
    { name: "Susp.", value: counts.suspended, color: "#7c3aed" },
  ];

  return (
    <>
      <PageHeader title={`Week overview · ${club.shortName}`} description={`${team.name}${season ? ` · ${season.name}` : ""} · ${counts.total} players in the squad`} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Stat testId="stat-available" label="Available" value={counts.available} icon={CheckCircle2} tone="bg-emerald-50 text-emerald-700" />
        <Stat testId="stat-injured" label="Injured" value={counts.injured} icon={AlertTriangle} tone="bg-red-50 text-red-700" />
        <Stat testId="stat-unavailable" label="Unavailable" value={counts.unavailable} icon={UserX} tone="bg-slate-100 text-slate-700" />
        <Stat testId="stat-doubtful" label="Doubtful" value={counts.doubtful} icon={HelpCircle} tone="bg-amber-50 text-amber-700" />
        <Stat testId="stat-pending" label="Pending responses" value={counts.pending} icon={Clock} tone="bg-blue-50 text-blue-700" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Squad readiness" description={counts.suspended ? `${counts.suspended} suspended not counted as available` : "Current status of every player"} />
          <CardBody><ReadinessChart data={chart} /></CardBody>
        </Card>

        <Card>
          <CardHeader title="This week" />
          <CardBody className="space-y-4 text-sm">
            {requests.map((r) => {
              const yes = r.responses.filter((x) => x.status === "YES").length;
              const pending = counts.total - r.responses.filter((x) => x.status !== "PENDING").length;
              return (
                <div key={r.id}>
                  <p className="font-medium">{r.title}</p>
                  <p className="text-xs text-slate-500">{formatDateTime(r.eventDate)}</p>
                  <p className="mt-1 text-xs"><span className="text-emerald-700">{yes} yes</span> · <span className="text-slate-500">{pending} awaiting reply</span></p>
                </div>
              );
            })}
            {!requests.length && <p className="text-slate-500">No availability requests this week.</p>}
            <LinkButton href="/availability" variant="outline" size="sm">Manage availability</LinkButton>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Next training session" action={<Activity size={16} className="text-slate-400" />} />
          <CardBody className="text-sm">
            {nextSession ? (
              <>
                <Link href={`/sessions/${nextSession.id}`} className="text-base font-semibold hover:text-brand-700">{nextSession.title}</Link>
                <p className="mt-1 text-xs text-slate-500">{formatDateTime(nextSession.scheduledAt)} · {nextSession.durationMin} min · {nextSession._count.blocks} blocks</p>
                <p className="mt-2 text-slate-600">{nextSession.objective}</p>
                <div className="mt-3 flex gap-2">
                  <LinkButton href={`/simulation/${nextSession.id}`} size="sm">Preview simulation</LinkButton>
                  <LinkButton href={`/sessions/${nextSession.id}`} size="sm" variant="outline">Edit</LinkButton>
                </div>
              </>
            ) : <p className="text-slate-500">No session scheduled. <Link href="/sessions/new" className="text-brand-700 underline">Plan one</Link>.</p>}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Next fixture" />
          <CardBody className="text-sm">
            {nextFixture ? (
              <>
                <Link href={`/matchday/${nextFixture.id}`} className="text-base font-semibold hover:text-brand-700">{nextFixture.isHome ? "vs" : "@"} {nextFixture.opponent}</Link>
                <p className="mt-1 text-xs text-slate-500">{formatDateTime(nextFixture.kickoffAt)} · {nextFixture.competition}</p>
                <p className="mt-2">Squad selected: <strong>{nextFixture.squad.filter((s) => s.role !== "OUT").length}</strong> / 18</p>
                <LinkButton href={`/matchday/${nextFixture.id}`} size="sm" className="mt-3">Open matchday</LinkButton>
              </>
            ) : <p className="text-slate-500">No upcoming fixture.</p>}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Watchlist" description="Players who are not fully available" />
          <ul className="divide-y divide-slate-100">
            {watchlist.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-2 px-5 py-2.5 text-sm">
                <div className="min-w-0">
                  <Link href={`/squad/${p.id}`} className="font-medium hover:text-brand-700">{p.firstName} {p.lastName}</Link>
                  <p className="truncate text-xs text-slate-500">{p.statusNote ?? "—"}{p.returnDate ? ` · back ${formatDate(p.returnDate)}` : ""}</p>
                </div>
                <StatusBadge status={p.status} />
              </li>
            ))}
            {!watchlist.length && <li className="px-5 py-4 text-sm text-slate-500">Everyone is available <Badge color="green">all clear</Badge></li>}
          </ul>
        </Card>
      </div>
    </>
  );
}
