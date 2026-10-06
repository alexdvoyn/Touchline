import { db } from "@/lib/db";

const DAY = 86400_000;
const pct = (n: number, d: number) => (d === 0 ? 0 : Math.round((n / d) * 100));
const short = (d: Date) => d.toLocaleDateString("en-IE", { day: "numeric", month: "short" });

export async function getReportData(teamId: string) {
  const now = new Date();
  const [players, sessions, requests, injuries, fixtures] = await Promise.all([
    db.player.findMany({ where: { teamId }, include: { attendance: true, responses: { include: { request: true } }, squadEntries: { include: { fixture: true } } } }),
    db.trainingSession.findMany({ where: { teamId, isTemplate: false }, include: { attendance: true }, orderBy: { scheduledAt: "asc" } }),
    db.availabilityRequest.findMany({ where: { teamId, eventDate: { lt: now } }, include: { responses: true }, orderBy: { eventDate: "asc" } }),
    db.injury.findMany({ where: { player: { teamId } }, include: { player: true }, orderBy: { startedOn: "desc" } }),
    db.fixture.findMany({ where: { teamId }, orderBy: { kickoffAt: "desc" }, include: { squad: { include: { player: true } } } }),
  ]);

  const attendance = sessions
    .filter((s) => s.status === "COMPLETED" && s.attendance.length > 0)
    .slice(-10)
    .map((s) => {
      const attended = s.attendance.filter((a) => a.attended).length;
      return { name: short(s.scheduledAt ?? s.createdAt), title: s.title, attended, total: s.attendance.length, rate: pct(attended, s.attendance.length) };
    });

  const trend = requests.slice(-10).map((r) => {
    const total = r.responses.length || 1;
    const c = (s: string) => r.responses.filter((x) => x.status === s).length;
    return { name: short(r.eventDate), yes: pct(c("YES"), total), maybe: pct(c("MAYBE"), total), no: pct(c("NO"), total), pending: pct(c("PENDING"), total) };
  });

  const injuryRows = injuries.map((i) => ({
    id: i.id, player: `${i.player.firstName} ${i.player.lastName}`, description: i.description, severity: i.severity,
    startedOn: i.startedOn, returnedOn: i.returnedOn, expectedReturn: i.expectedReturn,
    days: Math.max(1, Math.round(((i.returnedOn ?? now).getTime() - i.startedOn.getTime()) / DAY)),
    open: !i.returnedOn,
  }));
  const injurySummary = {
    total: injuryRows.length,
    open: injuryRows.filter((i) => i.open).length,
    totalDays: injuryRows.reduce((s, i) => s + i.days, 0),
    avgDays: injuryRows.length ? Math.round(injuryRows.reduce((s, i) => s + i.days, 0) / injuryRows.length) : 0,
  };

  const reliability = players
    .map((p) => {
      const past = p.responses.filter((r) => r.request.eventDate < now);
      const answered = past.filter((r) => r.status !== "PENDING").length;
      const yes = past.filter((r) => r.status === "YES").length;
      const att = p.attendance.filter((a) => a.attended).length;
      const responseRate = pct(answered, past.length);
      const attendanceRate = pct(att, p.attendance.length);
      const score = p.attendance.length ? Math.round(responseRate * 0.4 + attendanceRate * 0.6) : responseRate;
      return { id: p.id, name: `${p.firstName} ${p.lastName}`, responseRate, yesRate: pct(yes, past.length), attendanceRate, score };
    })
    .sort((a, b) => b.score - a.score);

  const selection = players
    .map((p) => {
      const entries = p.squadEntries.filter((e) => e.role !== "OUT");
      return {
        id: p.id, name: `${p.firstName} ${p.lastName}`,
        starts: entries.filter((e) => e.role === "STARTER").length,
        bench: entries.filter((e) => e.role === "BENCH").length,
      };
    })
    .filter((s) => s.starts + s.bench > 0)
    .sort((a, b) => b.starts - a.starts || b.bench - a.bench);

  const recent = sessions.filter((s) => (s.scheduledAt ?? now) >= new Date(now.getTime() - 90 * DAY) && (s.scheduledAt ?? now) <= now);
  const count = (st: string) => recent.filter((s) => s.status === st).length;
  const sessionStats = {
    completed: count("COMPLETED"), cancelled: count("CANCELLED"), planned: count("PLANNED") + count("DRAFT"),
    completionRate: pct(count("COMPLETED"), recent.length),
    avgAttendance: attendance.length ? Math.round(attendance.reduce((s, a) => s + a.rate, 0) / attendance.length) : 0,
  };

  return { attendance, trend, injuryRows, injurySummary, reliability, selection, sessionStats, fixtures: fixtures.length };
}
