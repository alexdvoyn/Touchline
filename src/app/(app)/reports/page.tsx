import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";
import { requirePermission } from "@/modules/auth/session";
import { AttendanceChart, TrendChart } from "@/modules/reports/ReportCharts";
import { getReportData } from "@/modules/reports/queries";
import { getTeamContext } from "@/modules/teams/context";

function Kpi({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <Card className="p-5">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-semibold tabular-nums">{value}</p>
      {sub && <p className="mt-1 text-xs text-slate-500">{sub}</p>}
    </Card>
  );
}

export default async function ReportsPage() {
  const auth = await requirePermission("reports.view");
  const { team } = await getTeamContext(auth);
  const r = await getReportData(team.id);

  return (
    <>
      <PageHeader title="Reports" description="Attendance, availability, injuries, reliability and selection at a glance." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Avg. attendance" value={`${r.sessionStats.avgAttendance}%`} sub="last completed sessions" />
        <Kpi label="Session completion" value={`${r.sessionStats.completionRate}%`} sub={`${r.sessionStats.completed} done · ${r.sessionStats.cancelled} cancelled (90 days)`} />
        <Kpi label="Open injuries" value={r.injurySummary.open} sub={`${r.injurySummary.totalDays} days lost this season`} />
        <Kpi label="Avg. time out" value={`${r.injurySummary.avgDays}d`} sub={`${r.injurySummary.total} injuries recorded`} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card><CardHeader title="Training attendance" description="Players attending vs. squad size" /><CardBody>{r.attendance.length ? <AttendanceChart data={r.attendance} /> : <p className="text-sm text-slate-500">No attendance recorded yet.</p>}</CardBody></Card>
        <Card><CardHeader title="Availability trend" description="Share of squad by response, per event" /><CardBody>{r.trend.length ? <TrendChart data={r.trend} /> : <p className="text-sm text-slate-500">No past events.</p>}</CardBody></Card>

        <Card>
          <CardHeader title="Squad reliability" description="Reply rate and training attendance combined" />
          <table className="w-full text-sm" data-testid="reliability-table">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="px-5 py-2">Player</th><th className="px-3 py-2">Replies</th><th className="px-3 py-2">Attendance</th><th className="px-3 py-2">Score</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {r.reliability.map((p) => (
                <tr key={p.id}><td className="px-5 py-2 font-medium">{p.name}</td><td className="px-3 py-2">{p.responseRate}%</td><td className="px-3 py-2">{p.attendanceRate}%</td>
                  <td className="px-3 py-2"><Badge color={p.score >= 85 ? "green" : p.score >= 65 ? "amber" : "red"}>{p.score}</Badge></td></tr>
              ))}
            </tbody>
          </table>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Injuries & time out" />
            <ul className="divide-y divide-slate-100">
              {r.injuryRows.map((i) => (
                <li key={i.id} className="flex items-center justify-between px-5 py-2.5 text-sm">
                  <div><p className="font-medium">{i.player}</p><p className="text-xs text-slate-500">{i.description} · {formatDate(i.startedOn)}</p></div>
                  <div className="text-right"><p className="tabular-nums">{i.days}d</p><Badge color={i.open ? "red" : "green"}>{i.open ? "open" : "recovered"}</Badge></div>
                </li>
              ))}
              {!r.injuryRows.length && <li className="px-5 py-4 text-sm text-slate-500">No injuries recorded.</li>}
            </ul>
          </Card>
          <Card>
            <CardHeader title="Matchday selection history" description="Starts and bench appearances" />
            <ul className="divide-y divide-slate-100">
              {r.selection.slice(0, 12).map((s) => (
                <li key={s.id} className="flex items-center justify-between px-5 py-2 text-sm"><span className="font-medium">{s.name}</span><span className="text-xs text-slate-500">{s.starts} starts · {s.bench} bench</span></li>
              ))}
              {!r.selection.length && <li className="px-5 py-4 text-sm text-slate-500">No squads selected yet.</li>}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
