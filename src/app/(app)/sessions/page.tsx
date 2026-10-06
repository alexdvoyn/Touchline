import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button, LinkButton } from "@/components/ui/button";
import { Card, CardHeader, PageHeader } from "@/components/ui/card";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/utils";
import { can } from "@/modules/auth/rbac";
import { requirePermission } from "@/modules/auth/session";
import { duplicateSession } from "@/modules/sessions/actions";
import { getTeamContext } from "@/modules/teams/context";
import type { Prisma } from "@prisma/client";

type Row = Prisma.TrainingSessionGetPayload<{ include: { _count: { select: { blocks: true; scenes: true } } } }>;

const STATUS_COLOR = { DRAFT: "slate", PLANNED: "blue", COMPLETED: "green", CANCELLED: "red" } as const;

function List({ rows, canManage, empty }: { rows: Row[]; canManage: boolean; empty: string }) {
  if (!rows.length) return <p className="px-5 py-6 text-sm text-slate-500">{empty}</p>;
  return (
    <ul className="divide-y divide-slate-100">
      {rows.map((s) => (
        <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3" data-testid="session-row">
          <div className="min-w-0">
            <Link href={`/sessions/${s.id}`} className="font-medium text-slate-900 hover:text-brand-700">{s.title}</Link>
            <p className="mt-0.5 text-xs text-slate-500">
              {formatDateTime(s.scheduledAt)} · {s.durationMin} min · {s._count.blocks} blocks · {s._count.scenes} scenes
            </p>
            <div className="mt-1 flex flex-wrap gap-1">
              {s.tags.map((t) => <Badge key={t}>{t}</Badge>)}
              {s.aiGenerated && <Badge color="purple">AI draft</Badge>}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge color={STATUS_COLOR[s.status]}>{s.status.toLowerCase()}</Badge>
            <LinkButton href={`/simulation/${s.id}`} variant="outline" size="sm">Simulation</LinkButton>
            {canManage && (
              <form action={duplicateSession}>
                <input type="hidden" name="sessionId" value={s.id} />
                <Button variant="ghost" size="sm" type="submit">Reuse</Button>
              </form>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

export default async function SessionsPage() {
  const auth = await requirePermission("session.view");
  const { team } = await getTeamContext(auth);
  const rows = await db.trainingSession.findMany({
    where: { teamId: team.id },
    include: { _count: { select: { blocks: true, scenes: true } } },
    orderBy: [{ scheduledAt: "desc" }, { createdAt: "desc" }],
  });
  const manage = can(auth.role, "session.manage");
  const now = new Date();
  const templates = rows.filter((r) => r.isTemplate);
  const upcoming = rows.filter((r) => !r.isTemplate && (r.status === "DRAFT" || r.status === "PLANNED") && (!r.scheduledAt || r.scheduledAt >= now));
  const past = rows.filter((r) => !r.isTemplate && !upcoming.includes(r));
  return (
    <>
      <PageHeader
        title="Training sessions"
        description="Plan, simulate and reuse sessions."
        actions={manage && <LinkButton href="/sessions/new" data-testid="new-session">New session</LinkButton>}
      />
      <div className="space-y-6">
        <Card><CardHeader title="Upcoming & drafts" /><List rows={upcoming.sort((a, b) => (a.scheduledAt?.getTime() ?? Infinity) - (b.scheduledAt?.getTime() ?? Infinity))} canManage={manage} empty="Nothing planned. Create a session to get started." /></Card>
        <Card><CardHeader title="Templates" description="Reusable sessions. Press Reuse to copy one into a new draft." /><List rows={templates} canManage={manage} empty="No templates yet. Tick “Save as reusable template” on any session." /></Card>
        <Card><CardHeader title="Past sessions" /><List rows={past} canManage={manage} empty="No past sessions." /></Card>
      </div>
    </>
  );
}
