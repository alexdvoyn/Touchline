"use client";

import { useActionState, useState } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";
import { generateSessionFromPrompt } from "@/modules/sessions/actions";

const EXAMPLE = "I have 16 players, 90 minutes, small pitch, focus on pressing and finishing, 2 players returning from injury, end with a conditioned game";

export function GeneratorForm() {
  const [state, action, pending] = useActionState(generateSessionFromPrompt, undefined);
  const [prompt, setPrompt] = useState("");
  return (
    <form action={action} className="space-y-4">
      <Field label="Describe the session you want">
        <Textarea name="prompt" rows={4} value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder={EXAMPLE} required minLength={10} data-testid="ai-prompt" />
      </Field>
      <button type="button" className="text-xs text-brand-700 underline" onClick={() => setPrompt(EXAMPLE)}>Use example brief</button>
      <Field label="Schedule for (optional)"><Input name="scheduledAt" type="datetime-local" /></Field>
      {state?.error && <p role="alert" className="text-sm text-red-600">{state.error}</p>}
      <Button type="submit" disabled={pending} data-testid="generate-session"><Sparkles size={14} /> {pending ? "Generating…" : "Generate draft session"}</Button>
      <p className="text-xs text-slate-500">The result is saved as an editable draft with drill blocks and a simulation storyboard. You stay in control.</p>
    </form>
  );
}
