"use client";

import { useState, useTransition } from "react";
import { Plus, Trash2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { saveSession } from "./actions";
import { TACTICAL_TAGS, type BlockInput, type SessionInput } from "./schema";

const toLines = (a: string[]) => a.join("\n");
const fromLines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);
const fromCsv = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);

const emptyBlock = (): BlockInput => ({
  name: "New drill", phase: "Main", objective: "", description: "", durationMin: 15, intensity: "MEDIUM",
  pitchArea: "Half pitch", playerCount: 12, equipment: [], coachingPoints: [], transitionNote: "",
});

export function SessionEditor({ id, initial }: { id: string; initial: SessionInput }) {
  const [v, setV] = useState<SessionInput>(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const set = <K extends keyof SessionInput>(k: K, val: SessionInput[K]) => setV((p) => ({ ...p, [k]: val }));
  const setBlock = (i: number, patch: Partial<BlockInput>) => setV((p) => ({ ...p, blocks: p.blocks.map((b, j) => (j === i ? { ...b, ...patch } : b)) }));
  const planned = v.blocks.reduce((s, b) => s + b.durationMin, 0);

  function submit() {
    setMsg(null);
    start(async () => {
      const res = await saveSession(id, v);
      setMsg({ ok: res.ok, text: res.ok ? "Session saved" : res.error ?? "Could not save" });
    });
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader title="Session overview" description="Everything here is editable. AI drafts are a starting point, not a decision." />
        <CardBody className="grid gap-4 md:grid-cols-6">
          <Field label="Title" className="md:col-span-4"><Input value={v.title} onChange={(e) => set("title", e.target.value)} aria-label="Session title" /></Field>
          <Field label="Status" className="md:col-span-2">
            <Select value={v.status} onChange={(e) => set("status", e.target.value as SessionInput["status"])}>
              {["DRAFT", "PLANNED", "COMPLETED", "CANCELLED"].map((s) => <option key={s}>{s}</option>)}
            </Select>
          </Field>
          <Field label="Objective" className="md:col-span-6"><Textarea rows={2} value={v.objective} onChange={(e) => set("objective", e.target.value)} /></Field>
          <Field label="Date & time" className="md:col-span-2"><Input type="datetime-local" value={v.scheduledAt ?? ""} onChange={(e) => set("scheduledAt", e.target.value || null)} /></Field>
          <Field label="Duration (min)" className="md:col-span-1"><Input type="number" min={5} value={v.durationMin} onChange={(e) => set("durationMin", Number(e.target.value) || 5)} /></Field>
          <Field label="Age / level tag" className="md:col-span-3"><Input value={v.levelTag} onChange={(e) => set("levelTag", e.target.value)} /></Field>
          <div className="md:col-span-6">
            <p className="mb-1 text-xs font-medium text-slate-600">Tactical focus</p>
            <div className="flex flex-wrap gap-2">
              {TACTICAL_TAGS.map((t) => {
                const on = v.tags.includes(t);
                return (
                  <button key={t} type="button" aria-pressed={on} onClick={() => set("tags", on ? v.tags.filter((x) => x !== t) : [...v.tags, t])}
                    className={`rounded-full border px-3 py-1 text-xs font-medium ${on ? "border-brand-700 bg-brand-50 text-brand-700" : "bg-white text-slate-600 hover:bg-slate-50"}`}>
                    {t}
                  </button>
                );
              })}
            </div>
          </div>
          <Field label="Equipment (comma separated)" className="md:col-span-3"><Input value={v.equipment.join(", ")} onChange={(e) => set("equipment", fromCsv(e.target.value))} /></Field>
          <Field label="Coaching points (one per line)" className="md:col-span-3"><Textarea rows={3} value={toLines(v.coachingPoints)} onChange={(e) => set("coachingPoints", fromLines(e.target.value))} /></Field>
          <Field label="Notes for players" className="md:col-span-3"><Textarea rows={3} value={v.playerNotes} onChange={(e) => set("playerNotes", e.target.value)} /></Field>
          <Field label="Notes for staff (private)" className="md:col-span-3"><Textarea rows={3} value={v.staffNotes} onChange={(e) => set("staffNotes", e.target.value)} /></Field>
          <label className="flex items-center gap-2 text-sm md:col-span-3"><input type="checkbox" checked={v.sharedWithPlayers} onChange={(e) => set("sharedWithPlayers", e.target.checked)} /> Share with players (schedule, preview and notes)</label>
          <label className="flex items-center gap-2 text-sm md:col-span-3"><input type="checkbox" checked={v.isTemplate} onChange={(e) => set("isTemplate", e.target.checked)} /> Save as reusable template</label>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Drill blocks"
          description={`${v.blocks.length} blocks · ${planned} min planned of ${v.durationMin} min${planned !== v.durationMin ? " (adjust to match)" : ""}`}
          action={<Button type="button" variant="outline" size="sm" onClick={() => set("blocks", [...v.blocks, emptyBlock()])}><Plus size={14} /> Add block</Button>}
        />
        <CardBody className="space-y-4">
          {v.blocks.length === 0 && <p className="text-sm text-slate-500">No blocks yet. Add a warm-up, main drills and a closing game.</p>}
          {v.blocks.map((b, i) => (
            <div key={i} className="rounded-lg border border-slate-200 p-4" data-testid="block">
              <div className="mb-3 flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-ink text-xs font-semibold text-white">{i + 1}</span>
                <Input value={b.name} onChange={(e) => setBlock(i, { name: e.target.value })} className="font-medium" aria-label={`Block ${i + 1} name`} />
                <Button type="button" variant="ghost" size="sm" aria-label="Remove block" onClick={() => set("blocks", v.blocks.filter((_, j) => j !== i))}><Trash2 size={14} /></Button>
              </div>
              <div className="grid gap-3 md:grid-cols-6">
                <Field label="Phase"><Select value={b.phase} onChange={(e) => setBlock(i, { phase: e.target.value })}>{["Warm-up", "Main", "Game", "Cool-down"].map((p) => <option key={p}>{p}</option>)}</Select></Field>
                <Field label="Minutes"><Input type="number" min={1} value={b.durationMin} onChange={(e) => setBlock(i, { durationMin: Number(e.target.value) || 1 })} /></Field>
                <Field label="Intensity"><Select value={b.intensity} onChange={(e) => setBlock(i, { intensity: e.target.value as BlockInput["intensity"] })}>{["LOW", "MEDIUM", "HIGH", "MAX"].map((p) => <option key={p}>{p}</option>)}</Select></Field>
                <Field label="Pitch area"><Input value={b.pitchArea} onChange={(e) => setBlock(i, { pitchArea: e.target.value })} /></Field>
                <Field label="Players"><Input type="number" min={1} value={b.playerCount} onChange={(e) => setBlock(i, { playerCount: Number(e.target.value) || 1 })} /></Field>
                <Field label="Equipment"><Input value={b.equipment.join(", ")} onChange={(e) => setBlock(i, { equipment: fromCsv(e.target.value) })} /></Field>
                <Field label="Objective" className="md:col-span-3"><Textarea rows={2} value={b.objective} onChange={(e) => setBlock(i, { objective: e.target.value })} /></Field>
                <Field label="Description" className="md:col-span-3"><Textarea rows={2} value={b.description} onChange={(e) => setBlock(i, { description: e.target.value })} /></Field>
                <Field label="Coaching points (one per line)" className="md:col-span-3"><Textarea rows={2} value={toLines(b.coachingPoints)} onChange={(e) => setBlock(i, { coachingPoints: fromLines(e.target.value) })} /></Field>
                <Field label="Transition to next block" className="md:col-span-3"><Textarea rows={2} value={b.transitionNote} onChange={(e) => setBlock(i, { transitionNote: e.target.value })} /></Field>
              </div>
            </div>
          ))}
        </CardBody>
      </Card>

      <div className="sticky bottom-4 flex items-center justify-end gap-3 rounded-xl border bg-white/95 p-3 shadow-card backdrop-blur">
        {msg && <span role="status" className={`text-sm ${msg.ok ? "text-emerald-700" : "text-red-600"}`}>{msg.text}</span>}
        <Button type="button" onClick={submit} disabled={pending} data-testid="save-session"><Save size={14} /> {pending ? "Saving…" : "Save session"}</Button>
      </div>
    </div>
  );
}
