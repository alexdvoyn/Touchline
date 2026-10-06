import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/form";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/utils";
import { can } from "@/modules/auth/rbac";
import { requirePermission } from "@/modules/auth/session";
import { createFixture } from "@/modules/matchday/actions";
import { getTeamContext } from "@/modules/teams/context";

export default async function MatchdayPage() {
  const auth = await requirePermission("matchday.view");
  const { team } = await getTeamContext(auth);
  const fixtures = await db.fixture.findMany({ where: { teamId: team.id }, orderBy: { kickoffAt: "desc" }, include: { squad: true, boards: true } });
  const manage = can(auth.role, "matchday.manage");
  return (
    <>
      <PageHeader title="Matchday" description="Fixtures, squad selection and tactical plans." />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card>
          <CardHeader title="Fixtures" />
          <ul className="divide-y divide-slate-100">
            {fixtures.map((f) => (
              <li key={f.id} className="flex items-center justify-between gap-3 px-5 py-3" data-testid="fixture-row">
                <div>
                  <Link href={`/matchday/${f.id}`} className="font-medium hover:text-brand-700">{f.isHome ? "vs" : "@"} {f.opponent}</Link>
                  <p className="text-xs text-slate-500">{formatDateTime(f.kickoffAt)} · {f.competition ?? "Friendly"}{f.venue ? ` · ${f.venue}` : ""}</p>
                </div>
                <div className="flex items-center gap-2">
                  {f.status === "COMPLETED" ? <Badge color={f.goalsFor! > f.goalsAgainst! ? "green" : f.goalsFor! < f.goalsAgainst! ? "red" : "slate"}>{f.goalsFor}–{f.goalsAgainst}</Badge> : <Badge color="blue">{f.squad.filter((s) => s.role !== "OUT").length} selected</Badge>}
                  {f.boards.length > 0 && <Badge color="purple">{f.boards.length} plan(s)</Badge>}
                </div>
              </li>
            ))}
            {!fixtures.length && <li className="px-5 py-6 text-sm text-slate-500">No fixtures yet.</li>}
          </ul>
        </Card>
        {manage && (
          <Card>
            <CardHeader title="Create fixture" />
            <CardBody>
              <form action={createFixture} className="space-y-3">
                <Field label="Opponent"><Input name="opponent" required data-testid="fixture-opponent" /></Field>
                <Field label="Competition"><Input name="competition" placeholder="League" /></Field>
                <Field label="Kick-off"><Input name="kickoffAt" type="datetime-local" required data-testid="fixture-kickoff" /></Field>
                <Field label="Venue"><Input name="venue" /></Field>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isHome" defaultChecked /> Home fixture</label>
                <Button type="submit" data-testid="create-fixture">Create fixture</Button>
              </form>
            </CardBody>
          </Card>
        )}
      </div>
    </>
  );
}
