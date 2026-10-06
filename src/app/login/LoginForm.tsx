"use client";

import { useActionState } from "react";
import { login } from "@/modules/auth/actions";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";

const DEMO = [
  ["Head coach", "coach@liffeyrovers.test"],
  ["Assistant coach", "assistant@liffeyrovers.test"],
  ["Physio", "physio@liffeyrovers.test"],
  ["Player", "player@liffeyrovers.test"],
];

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <div className="w-full max-w-sm">
      <h2 className="text-2xl font-semibold">Sign in</h2>
      <p className="mb-6 mt-1 text-sm text-slate-500">Use your club account to continue.</p>
      <form action={action} className="space-y-4">
        <Field label="Email"><Input name="email" type="email" required autoComplete="username" defaultValue="coach@liffeyrovers.test" /></Field>
        <Field label="Password"><Input name="password" type="password" required autoComplete="current-password" defaultValue="touchline123" /></Field>
        {state?.error && <p role="alert" className="text-sm text-red-600">{state.error}</p>}
        <Button type="submit" className="w-full" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</Button>
      </form>
      <div className="mt-8 rounded-lg border border-dashed p-4 text-xs text-slate-500">
        <p className="mb-2 font-medium text-slate-700">Demo accounts (password: touchline123)</p>
        <ul className="space-y-1">{DEMO.map(([r, e]) => <li key={e}>{r}: <code>{e}</code></li>)}</ul>
      </div>
    </div>
  );
}
