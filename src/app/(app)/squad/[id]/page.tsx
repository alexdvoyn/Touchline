import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { can } from "@/modules/auth/rbac";
import { requirePermission } from "@/modules/auth/session";
import { updateFitnessNotes, updatePlayerDetails } from "@/modules/players/actions";
import { StatusForm } from "../StatusForm";

const POSITIONS = ["GK", "RB", "CB", "LB", "RWB", "LWB", "CDM", "CM", "CAM", "RM", "LM", "RW", "LW", "ST"];

export default async function PlayerPage({ params }: { params: Promise<{ id: string }> }) {
  const auth = await requirePermission("squad.view");
  const { id } = await params;
  const p = await db.player.findFirst({ where: { id, clubId: auth.clubId }, include: { injuries: { orderBy: { startedOn: "desc" } } } });
  if (!p) notFound();
  const manage = can(auth.role, "squad.manage");
  const physio = can(auth.role, "injury.manage");

  return (
    <>
      <PageHeader
        title={`${p.squadNumber ? `#${p.squadNumber} ` : ""}${p.firstName} ${p.lastName}`}
        description={`${p.position} · ${p.dominantFoot.toLowerCase()} footed`}
        actions={<><StatusBadge status={p.status} /><Link href="/squad" className="text-sm text-slate-500 hover:underline">← Squad</Link></>}
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          {physio && (
            <Card>
              <CardHeader title="Status" description={p.returnDate ? `Expected back ${formatDate(p.returnDate)}` : undefined} />
              <CardBody><StatusForm player={p} /></CardBody>
            </Card>
          )}
          <Card>
            <CardHeader title="Fitness notes" description="Visible to medical and coaching staff." />
            <CardBody>
              {physio ? (
                <form action={updateFitnessNotes} className="space-y-3">
                  <input type="hidden" name="playerId" value={p.id} />
                  <Textarea name="fitnessNotes" rows={4} defaultValue={p.fitnessNotes ?? ""} />
                  <Button type="submit" variant="outline" size="sm">Save fitness notes</Button>
                </form>
              ) : <p className="whitespace-pre-line text-sm">{p.fitnessNotes || "—"}</p>}
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Injury history" />
            <ul className="divide-y divide-slate-100">
              {p.injuries.map((i) => (
                <li key={i.id} className="px-5 py-3 text-sm">
                  <div className="flex items-center justify-between"><span className="font-medium">{i.description}</span><Badge color={i.returnedOn ? "green" : "red"}>{i.returnedOn ? "Recovered" : "Open"}</Badge></div>
                  <p className="text-xs text-slate-500">{formatDate(i.startedOn)} → {formatDate(i.returnedOn ?? i.expectedReturn)} · {i.severity.toLowerCase()}</p>
                </li>
              ))}
              {!p.injuries.length && <li className="px-5 py-4 text-sm text-slate-500">No injuries recorded.</li>}
            </ul>
          </Card>
        </div>
        {manage && (
          <Card>
            <CardHeader title="Profile & internal notes" description="Coach notes are private to coaching staff." />
            <CardBody>
              <form action={updatePlayerDetails} className="grid gap-3 md:grid-cols-2">
                <input type="hidden" name="playerId" value={p.id} />
                <Field label="First name"><Input name="firstName" defaultValue={p.firstName} required /></Field>
                <Field label="Last name"><Input name="lastName" defaultValue={p.lastName} required /></Field>
                <Field label="Squad number"><Input name="squadNumber" type="number" defaultValue={p.squadNumber ?? ""} /></Field>
                <Field label="Position"><Select name="position" defaultValue={p.position}>{POSITIONS.map((x) => <option key={x}>{x}</option>)}</Select></Field>
                <Field label="Dominant foot"><Select name="dominantFoot" defaultValue={p.dominantFoot}><option value="RIGHT">Right</option><option value="LEFT">Left</option><option value="BOTH">Both</option></Select></Field>
                <Field label="Email"><Input name="email" type="email" defaultValue={p.email ?? ""} /></Field>
                <Field label="Phone" className="md:col-span-2"><Input name="phone" defaultValue={p.phone ?? ""} /></Field>
                <Field label="Fitness notes" className="md:col-span-2"><Textarea name="fitnessNotes" rows={2} defaultValue={p.fitnessNotes ?? ""} /></Field>
                <Field label="Internal coach notes" className="md:col-span-2"><Textarea name="coachNotes" rows={4} defaultValue={p.coachNotes ?? ""} /></Field>
                <div className="md:col-span-2"><Button type="submit">Save player</Button></div>
              </form>
            </CardBody>
          </Card>
        )}
      </div>
    </>
  );
}
