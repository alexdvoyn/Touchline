import { SignJWT, jwtVerify } from "jose";
import type { Role } from "@prisma/client";
import { env } from "@/lib/env";

export const SESSION_COOKIE = "touchline_session";

export interface SessionPayload {
  userId: string;
  name: string;
  email: string;
  role: Role;
  clubId: string;
  teamId: string | null;
  playerId: string | null;
}

const key = () => new TextEncoder().encode(env.authSecret());

export async function signSession(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(key());
}

export async function verifySession(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}
