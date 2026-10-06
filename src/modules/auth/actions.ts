"use server";

import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { SESSION_COOKIE, signSession } from "./token";

const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) });

export async function login(_prev: { error?: string } | undefined, formData: FormData) {
  const parsed = loginSchema.safeParse({
    email: String(formData.get("email") ?? "").trim().toLowerCase(),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: "Enter a valid email and password." };

  const user = await db.user.findUnique({
    where: { email: parsed.data.email },
    include: { memberships: { take: 1, orderBy: { id: "asc" } }, player: { select: { id: true } } },
  });
  const membership = user?.memberships[0];
  if (!user || !membership || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
    return { error: "Invalid email or password." };
  }

  const token = await signSession({
    userId: user.id,
    name: user.name,
    email: user.email,
    role: membership.role,
    clubId: membership.clubId,
    teamId: membership.teamId,
    playerId: user.player?.id ?? null,
  });
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.INSECURE_COOKIES !== "1",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  redirect(membership.role === "PLAYER" ? "/player" : "/dashboard");
}

export async function logout() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  redirect("/login");
}
