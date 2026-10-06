import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/card";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { ROLE_LABELS, ROLE_PERMISSIONS, can } from "@/modules/auth/rbac";
import { requirePermission } from "@/modules/auth/session";
import { getTeamContext } from "@/modules/teams/context";

export default async function SettingsPage() {
  const auth = await requirePermission("squad.view");
  const { club, team, season } = await getTeamContext(auth);
  const members = await db.membership.findMany({ where: { clubId: club.id, role: { not: "PLAYER" } }, include: { user: true }, orderBy: { role: "asc" } });
  const aiLive = env.aiProvider() === "openai" && !!env.openaiKey();
  const admin = can(auth.role, "settings.manage");

  return (
    <>
      <PageHeader title="Settings" description="Club, staff and platform configuration." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Club" />
          <CardBody className="space-y-1 text-sm">
            <p><span className="text-slate-500">Club:</span> {club.name}</p>
            <p><span className="text-slate-500">Team:</span> {team.name} · {team.level}</p>
            <p><span className="text-slate-500">Competition:</span> {team.competition ?? "—"}</p>
            <p><span className="text-slate-500">Season:</span> {season?.name ?? "—"}</p>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="AI assistant" description="Provider-agnostic, optional" />
          <CardBody className="space-y-2 text-sm">
            <p>Active provider: <Badge color={aiLive ? "green" : "slate"}>{aiLive ? `OpenAI-compatible (${env.openaiModel()})` : "Offline mock"}</Badge></p>
            <p className="text-xs text-slate-500">Set AI_PROVIDER=openai and OPENAI_API_KEY to enable a live model. See docs/ai.md.</p>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Staff" />
          <ul className="divide-y divide-slate-100">
            {members.map((m) => (
              <li key={m.id} className="flex items-center justify-between px-5 py-2.5 text-sm"><div><p className="font-medium">{m.user.name}</p><p className="text-xs text-slate-500">{m.user.email}</p></div><Badge color="blue">{ROLE_LABELS[m.role]}</Badge></li>
            ))}
          </ul>
        </Card>
        {admin && (
          <Card>
            <CardHeader title="Role permissions" />
            <CardBody className="space-y-2 text-xs">
              {(Object.keys(ROLE_PERMISSIONS) as (keyof typeof ROLE_PERMISSIONS)[]).map((role) => (
                <div key={role}><p className="font-medium text-slate-700">{ROLE_LABELS[role]}</p><p className="text-slate-500">{ROLE_PERMISSIONS[role].join(", ")}</p></div>
              ))}
            </CardBody>
          </Card>
        )}
      </div>
    </>
  );
}
