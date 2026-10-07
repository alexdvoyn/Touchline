"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login } from "@/modules/auth/actions";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, { email: "" });
  return (
    <div className="w-full max-w-sm">
      <h2 className="text-2xl font-semibold">Sign in</h2>
      <p className="mb-6 mt-1 text-sm text-slate-500">Use your club account to continue.</p>
      <form action={action} className="space-y-4">
        <Field label="Email"><Input name="email" type="email" required autoComplete="username" defaultValue={state?.email ?? ""} /></Field>
        <Field label="Password"><Input name="password" type="password" required autoComplete="current-password" /></Field>
        {state?.error && <p role="alert" className="text-sm text-red-600">{state.error}</p>}
        <Button type="submit" className="w-full" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</Button>
      </form>
      <p className="mt-6 text-sm text-slate-500">
        New to Touchline?{" "}
        <Link href="/register" className="font-medium text-brand-700 hover:underline">
          Create your club account
        </Link>
        .
      </p>
    </div>
  );
}
