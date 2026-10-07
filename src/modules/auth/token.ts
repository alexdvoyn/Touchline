import { SignJWT } from "jose/jwt/sign";
import { jwtVerify } from "jose/jwt/verify";
import type { JWTPayload } from "jose";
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

const roles = [
  "PLATFORM_ADMIN",
  "CLUB_ADMIN",
  "HEAD_COACH",
  "ASSISTANT_COACH",
  "ANALYST",
  "PHYSIO",
  "PLAYER",
] as const;

function isRole(value: unknown): value is Role {
  return roles.some((role) => role === value);
}

function isSessionPayload(payload: JWTPayload): payload is JWTPayload & SessionPayload {
  return (
    typeof payload.userId === "string" &&
    typeof payload.name === "string" &&
    typeof payload.email === "string" &&
    isRole(payload.role) &&
    typeof payload.clubId === "string" &&
    (payload.teamId === null || typeof payload.teamId === "string") &&
    (payload.playerId === null || typeof payload.playerId === "string")
  );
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
    return isSessionPayload(payload) ? payload : null;
  } catch {
    return null;
  }
}
