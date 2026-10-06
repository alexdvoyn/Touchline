import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { can, type Permission } from "./rbac";
import { SESSION_COOKIE, verifySession, type SessionPayload } from "./token";

export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  return verifySession(store.get(SESSION_COOKIE)?.value);
}

export async function requireSession(): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

export class ForbiddenError extends Error {
  constructor(permission: string) {
    super(`Forbidden: missing permission ${permission}`);
  }
}

/** For pages: redirects unauthenticated users and bounces users lacking the permission. */
export async function requirePermission(permission: Permission): Promise<SessionPayload> {
  const session = await requireSession();
  if (!can(session.role, permission)) {
    redirect(session.role === "PLAYER" ? "/player" : "/dashboard");
  }
  return session;
}

/** For server actions: throws when the permission is missing. */
export async function assertPermission(permission: Permission): Promise<SessionPayload> {
  const session = await requireSession();
  if (!can(session.role, permission)) throw new ForbiddenError(permission);
  return session;
}
