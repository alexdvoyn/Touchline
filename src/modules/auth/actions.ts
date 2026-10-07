"use server";

import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { SESSION_COOKIE, signSession } from "./token";
import { buildCurrentSeasonWindow, slugifyClubName } from "./onboarding";

type LoginState = { error?: string; email?: string };
type RegisterState = {
  error?: string;
  values?: {
    name: string;
    email: string;
    clubName: string;
    teamName: string;
  };
};

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

const registerSchema = z
  .object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().toLowerCase().email(),
    password: z.string().min(8).max(72),
    confirmPassword: z.string().min(1),
    clubName: z.string().trim().min(2).max(100),
    teamName: z.string().trim().min(2).max(100),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

function registerValues(formData: FormData) {
  return {
    name: String(formData.get("name") ?? "").trim(),
    email: String(formData.get("email") ?? "").trim().toLowerCase(),
    clubName: String(formData.get("clubName") ?? "").trim(),
    teamName: String(formData.get("teamName") ?? "").trim(),
  };
}

function uniqueTargets(error: unknown): string[] {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") return [];
  const target = error.meta?.target;
  return Array.isArray(target) ? target.map(String) : typeof target === "string" ? [target] : [];
}

async function reserveClubSlug(name: string) {
  const base = slugifyClubName(name);
  const taken = new Set(
    (await db.club.findMany({
      where: { slug: { startsWith: base } },
      select: { slug: true },
    })).map((club) => club.slug),
  );
  if (!taken.has(base)) return base;
  let suffix = 2;
  while (taken.has(`${base}-${suffix}`)) suffix += 1;
  return `${base}-${suffix}`;
}

async function startSession(input: {
  userId: string;
  name: string;
  email: string;
  clubId: string;
  teamId: string | null;
  role: "PLATFORM_ADMIN" | "CLUB_ADMIN" | "HEAD_COACH" | "ASSISTANT_COACH" | "ANALYST" | "PHYSIO" | "PLAYER";
  playerId: string | null;
}) {
  const token = await signSession(input);
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.INSECURE_COOKIES !== "1",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function login(_prev: LoginState | undefined, formData: FormData): Promise<LoginState | void> {
  const parsed = loginSchema.safeParse({
    email: String(formData.get("email") ?? "").trim().toLowerCase(),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: "Enter a valid email and password.", email: String(formData.get("email") ?? "").trim() };

  let destination = "/dashboard";
  try {
    const user = await db.user.findUnique({
      where: { email: parsed.data.email },
      include: { memberships: { take: 1, orderBy: { id: "asc" } }, player: { select: { id: true } } },
    });
    const membership = user?.memberships[0];
    if (!user || !membership || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
      return { error: "Invalid email or password.", email: parsed.data.email };
    }

    await startSession({
      userId: user.id,
      name: user.name,
      email: user.email,
      role: membership.role,
      clubId: membership.clubId,
      teamId: membership.teamId,
      playerId: user.player?.id ?? null,
    });
    destination = membership.role === "PLAYER" ? "/player" : "/dashboard";
  } catch (error) {
    console.error("Unable to sign in", error);
    return { error: "Unable to sign in right now. Please try again.", email: parsed.data.email };
  }
  redirect(destination);
}

export async function register(_prev: RegisterState | undefined, formData: FormData): Promise<RegisterState | void> {
  const values = registerValues(formData);
  const parsed = registerSchema.safeParse({
    ...values,
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Enter all required details to create your account.",
      values,
    };
  }

  let created = false;
  try {
    const existing = await db.user.findUnique({ where: { email: parsed.data.email }, select: { id: true } });
    if (existing) return { error: "An account with that email already exists. Sign in instead.", values };

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const slug = await reserveClubSlug(parsed.data.clubName);
      const season = buildCurrentSeasonWindow();
      try {
        const account = await db.$transaction(async (tx) => {
          const club = await tx.club.create({
            data: {
              name: parsed.data.clubName,
              shortName: parsed.data.clubName,
              slug,
            },
          });
          const team = await tx.team.create({
            data: {
              clubId: club.id,
              name: parsed.data.teamName,
            },
          });
          await tx.season.create({
            data: {
              clubId: club.id,
              name: season.name,
              startsOn: season.startsOn,
              endsOn: season.endsOn,
              isCurrent: true,
            },
          });
          const user = await tx.user.create({
            data: {
              name: parsed.data.name,
              email: parsed.data.email,
              passwordHash,
            },
          });
          const membership = await tx.membership.create({
            data: {
              userId: user.id,
              clubId: club.id,
              teamId: team.id,
              role: "CLUB_ADMIN",
            },
          });
          return { club, team, user, membership };
        });

        await startSession({
          userId: account.user.id,
          name: account.user.name,
          email: account.user.email,
          role: account.membership.role,
          clubId: account.club.id,
          teamId: account.team.id,
          playerId: null,
        });
        created = true;
        break;
      } catch (error) {
        const targets = uniqueTargets(error);
        if (targets.some((target) => target.includes("slug"))) continue;
        if (targets.some((target) => target.includes("email"))) {
          return { error: "An account with that email already exists. Sign in instead.", values };
        }
        throw error;
      }
    }
  } catch (error) {
    console.error("Unable to create account", error);
    return { error: "Unable to create your account right now. Please try again.", values };
  }

  if (!created) return { error: "Unable to reserve your club right now. Please try again.", values };
  redirect("/dashboard");
}

export async function logout() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  redirect("/login");
}
