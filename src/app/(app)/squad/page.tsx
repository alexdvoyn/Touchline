import Link from "next/link";
import type { PlayerStatus } from "@prisma/client";
import { Badge, ResponseBadge, StatusBadge, STATUS_META } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/form";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { can } from "@/modules/auth/rbac";
import { requirePermission } from "@/modules/auth/session";
import { createPlayer } from "@/modules/players/actions";
import { getTeamContext } from "@/modules/teams/context";
import { StatusForm } from "./StatusForm";

const POSITIONS = ["GK", "RB", "CB", "LB", "RWB", "LWB", "CDM", "CM", "CAM", "RM", "LM", "RW", "LW", "ST"];

export default async function SquadPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const auth = await requirePermission("squad.view");
  const { status } = await searchParams;
  const { team } = await getTeamContext(auth);
  const filter = status && status in STATUS_META ? (status as PlayerStatus) : undefined;

  const [players, nextRequest] = await Promise.all([
    db.player.findMany({ where: { teamId: team.id, ...(filter ? { status: filter } : {}) }, orderBy: [{ squadNumber: "asc" }, { lastName: "asc" }] }),
    db.availabilityRequest.findFirst({
      where: { teamId: team.id, eventDate: { gte: new Date() } }, orderBy: { eventDate: "asc" }, include: { responses: true },
    }),
  ]);
  const respByPlayer = new Map(nextRequest?.responses.map((r) => [r.playerId, r.status]));
  const canStatus = can(auth.role, "injury.manage");
  const canAdd = can(auth.role, "squad.manage");

  return (
    <>
      <PageHeader title="Squad" description={`${team.name} · ${players.length} players${nextRequest ? ` · responses for: ${nextRequest.title}` : ""}`} />
      <div className="mb-4 flex flex-wrap gap-2">
        <Link href="/squad" className={`rounded-full border px-3 py-1 text-xs ${!filter ? "border-brand-700 bg-brand-50 text-brand-700" : "bg-white"}`}>All</Link>
        {(Object.keys(STATUS_META) as PlayerStatus[]).map((s) => (
          <Link key={s} href={`/squad?status=${s}`} className={`rounded-full border px-3 py-1 text-xs ${filter === s ? "border-brand-700 bg-brand-50 text-brand-700" : "bg-white"}`}>{STATUS_META[s].label}</Link>
        ))}
      </div>

      <Card className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-sm" data-testid="squad-table">
          <thead className="border-b bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">#</th><th className="px-4 py-3">Player</th><th className="px-4 py-3">Pos</th><th className="px-4 py-3">Foot</th>
              <th className="px-4 py-3">Status</th><th className="px-4 py-3">Next event</th><th className="px-4 py-3">{canStatus ? "Update status" : "Return"}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {players.map((p) => (
              <tr key={p.id} className={p.status !== "AVAILABLE" ? "bg-slate-50/60" : ""} data-testid={`player-row-${p.lastName}`}>
                <td className="px-4 py-3 font-semibold tabular-nums">{p.squadNumber ?? "–"}</td>
                <td className="px-4 py-3">
                  <Link href={`/squad/${p.id}`} className="font-medium hover:text-brand-700">{p.firstName} {p.lastName}</Link>
                  {p.statusNote && p.status !== "AVAILABLE" && <p className="text-xs text-slate-500">{p.statusNote}</p>}
                </td>
                <td className="px-4 py-3"><Badge>{p.position}</Badge></td>
                <td className="px-4 py-3 text-slate-600">{p.dominantFoot.toLowerCase()}</td>
                <td className="px-4 py-3" data-testid={`status-${p.lastName}`}><StatusBadge status={p.status} /></td>
                <td className="px-4 py-3"><ResponseBadge status={respByPlayer.get(p.id) ?? "PENDING"} /></td>
                <td className="px-4 py-3">{canStatus ? <StatusForm player={p} /> : formatDate(p.returnDate)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {canAdd && (
        <Card className="mt-6">
          <CardHeader title="Add player" />
          <CardBody>
            <form action={createPlayer} className="grid gap-3 md:grid-cols-4">
              <Field label="First name"><Input name="firstName" required /></Field>
              <Field label="Last name"><Input name="lastName" required /></Field>
              <Field label="Squad number"><Input name="squadNumber" type="number" min={1} max={99} /></Field>
              <Field label="Position"><Select name="position" defaultValue="CM">{POSITIONS.map((p) => <option key={p}>{p}</option>)}</Select></Field>
              <Field label="Dominant foot"><Select name="dominantFoot" defaultValue="RIGHT"><option value="RIGHT">Right</option><option value="LEFT">Left</option><option value="BOTH">Both</option></Select></Field>
              <Field label="Email"><Input name="email" type="email" /></Field>
              <Field label="Phone"><Input name="phone" /></Field>
              <div className="flex items-end"><Button type="submit">Add player</Button></div>
            </form>
          </CardBody>
        </Card>
      )}
    </>
  );
}
