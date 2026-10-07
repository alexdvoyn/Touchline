"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { register } from "@/modules/auth/actions";

export function RegisterForm() {
  const [state, action, pending] = useActionState(register, {
    values: {
      name: "",
      email: "",
      clubName: "",
      teamName: "First Team",
    },
  });
  const values = state?.values;

  return (
    <div className="w-full max-w-md">
      <h2 className="text-2xl font-semibold">Create your account</h2>
      <p className="mb-6 mt-1 text-sm text-slate-500">Start with a club admin account, then add your team and players inside the app.</p>
      <form action={action} className="space-y-4">
        <Field label="Your name"><Input name="name" required autoComplete="name" defaultValue={values?.name ?? ""} /></Field>
        <Field label="Email"><Input name="email" type="email" required autoComplete="email" defaultValue={values?.email ?? ""} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Password"><Input name="password" type="password" required autoComplete="new-password" minLength={8} /></Field>
          <Field label="Confirm password"><Input name="confirmPassword" type="password" required autoComplete="new-password" minLength={8} /></Field>
        </div>
        <Field label="Club name"><Input name="clubName" required defaultValue={values?.clubName ?? ""} placeholder="Riverside FC" /></Field>
        <Field label="First team name"><Input name="teamName" required defaultValue={values?.teamName ?? "First Team"} placeholder="First Team" /></Field>
        {state?.error && <p role="alert" className="text-sm text-red-600">{state.error}</p>}
        <Button type="submit" className="w-full" disabled={pending}>{pending ? "Creating account…" : "Create account"}</Button>
      </form>
      <p className="mt-6 text-sm text-slate-500">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-brand-700 hover:underline">
          Sign in
        </Link>
        .
      </p>
    </div>
  );
}
