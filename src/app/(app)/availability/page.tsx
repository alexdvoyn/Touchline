import { ResponseBadge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/form";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/utils";
import { can } from "@/modules/auth/rbac";
import { requirePermission } from "@/modules/auth/session";
import { createAvailabilityRequest, setResponse } from "@/modules/availability/actions";
import { getTeamContext } from "@/modules/teams/context";

export default async function AvailabilityPage() {
  const auth = await requirePermission("squad.view");
  const { team } = await getTeamContext(auth);
  const [players, requests] = await Promise.all([
    db.player.findMany({ where: { teamId: team.id }, orderBy: { squadNumber: "asc" } }),
    db.availabilityRequest.findMany({ where: { teamId: team.id, eventDate: { gte: new Date() } }, orderBy: { eventDate: "asc" }, include: { responses: true }, take: 6 }),
  ]);
  const manage = can(auth.role, "availability.request");

  return (
    <>
      <PageHeader title="Availability" description="Who is in, who is out, and who still owes a reply." />
      <div className="space-y-6">
        {requests.map((r) => {
          const byPlayer = new Map(r.responses.map((x) => [x.playerId, x]));
          const tally = { YES: 0, NO: 0, MAYBE: 0, PENDING: 0 };
          for (const p of players) tally[byPlayer.get(p.id)?.status ?? "PENDING"]++;
          return (
            <Card key={r.id} data-testid="availability-request">
              <CardHeader title={r.title} description={`${r.kind === "MATCH" ? "Match" : "Training"} · ${formatDateTime(r.eventDate)}${r.dueAt ? ` · reply by ${formatDateTime(r.dueAt)}` : ""}`}
                action={<div className="flex gap-2 text-xs"><span className="text-emerald-700">{tally.YES} yes</span><span className="text-red-700">{tally.NO} no</span><span className="text-amber-700">{tally.MAYBE} maybe</span><span className="text-slate-500">{tally.PENDING} pending</span></div>} />
              <div className="grid gap-px bg-slate-100 sm:grid-cols-2 xl:grid-cols-3">
                {players.map((p) => {
                  const resp = byPlayer.get(p.id);
                  const out = p.status === "INJURED" || p.status === "UNAVAILABLE" || p.status === "SUSPENDED";
                  return (
                    <div key={p.id} className={`flex items-center justify-between gap-2 px-4 py-2.5 ${out ? "bg-red-50/60" : "bg-white"}`}>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium"><span className="mr-1.5 tabular-nums text-slate-400">{p.squadNumber}</span>{p.firstName[0]}. {p.lastName}</p>
                        <div className="mt-0.5 flex gap-1">{p.status !== "AVAILABLE" && <StatusBadge status={p.status} />}<ResponseBadge status={resp?.status ?? "PENDING"} /></div>
                        {resp?.note && <p className="mt-0.5 truncate text-[11px] text-slate-500">“{resp.note}”</p>}
                      </div>
                      {manage && (
                        <form action={setResponse} className="flex shrink-0 gap-1">
                          <input type="hidden" name="requestId" value={r.id} />
                          <input type="hidden" name="playerId" value={p.id} />
                          {(["YES", "NO", "MAYBE"] as const).map((s) => (
                            <button key={s} name="status" value={s} title={`Mark ${s.toLowerCase()}`} className="rounded border border-slate-200 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 hover:bg-slate-100">{s[0]}</button>
                          ))}
                        </form>
                      )}
                    </div>
                  );
                })}
              </div>
            </Card>
          );
        })}
        {!requests.length && <Card><CardBody className="text-sm text-slate-500">No upcoming availability requests.</CardBody></Card>}

        {manage && (
          <Card>
            <CardHeader title="Request availability" description="Players are notified in their portal. Scheduling a session or fixture creates a request automatically." />
            <CardBody>
              <form action={createAvailabilityRequest} className="grid gap-3 md:grid-cols-5">
                <Field label="Type"><Select name="kind"><option value="TRAINING">Training</option><option value="MATCH">Match</option></Select></Field>
                <Field label="Title" className="md:col-span-2"><Input name="title" required placeholder="Thursday training" /></Field>
                <Field label="Event date"><Input name="eventDate" type="datetime-local" required /></Field>
                <Field label="Reply by"><Input name="dueAt" type="datetime-local" /></Field>
                <div><Button type="submit">Send request</Button></div>
              </form>
            </CardBody>
          </Card>
        )}
      </div>
    </>
  );
}
