import { logout } from "@/modules/auth/actions";
import { can, ROLE_LABELS } from "@/modules/auth/rbac";
import { requireSession } from "@/modules/auth/session";
import { getTeamContext } from "@/modules/teams/context";
import { NAV } from "@/components/layout/nav";
import { Sidebar } from "@/components/layout/Sidebar";
import { redirect } from "next/navigation";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession();
  if (session.role === "PLAYER") redirect("/player");
  const { club, team } = await getTeamContext(session);
  const allowed = NAV.filter((n) => can(session.role, n.permission)).map((n) => n.href);
  return (
    <div className="min-h-screen lg:flex">
      <Sidebar allowed={allowed} clubName={club.shortName} teamName={team.name} userName={session.name} roleLabel={ROLE_LABELS[session.role]} logoutAction={logout} />
      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
