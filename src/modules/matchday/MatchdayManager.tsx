"use client";

import { useMemo, useState, useTransition } from "react";
import { Plus, Save, Trash2, Wand2 } from "lucide-react";
import { Badge, ResponseBadge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { uid } from "@/modules/simulation/engine";
import { BoardPitch, type BoardPlayer } from "./BoardPitch";
import { FORMATIONS, formationSlots, type Formation } from "./formations";
import { assignToSlots, suggestStarters } from "./lineup";
import type { BoardInput, BoardScene, MatchdayInput } from "./schema";
import type { PlayerStatus, ResponseStatus } from "@prisma/client";

export interface RosterPlayer {
  id: string; firstName: string; lastName: string; number: number | null; position: string; status: PlayerStatus; response: ResponseStatus;
}

type Plan = "A" | "B";
type Role = "STARTER" | "BENCH";
type Sel = Record<string, Role>;

const SET_PIECES: { key: keyof MatchdayInput["setPieces"]; label: string }[] = [
  { key: "penalties", label: "Penalties" },
  { key: "cornersLeft", label: "Corners (left)" },
  { key: "cornersRight", label: "Corners (right)" },
  { key: "freeKicksDirect", label: "Direct free kicks" },
  { key: "freeKicksWide", label: "Wide free kicks" },
  { key: "throwIns", label: "Long throws" },
];

const blocked = (s: PlayerStatus) => s === "INJURED" || s === "SUSPENDED";

function baseScene(formation: Formation, name = "Base shape"): BoardScene {
  return { name, positions: formationSlots(formation).map((s) => ({ slot: s.id, playerId: null, x: s.x, y: s.y })), annotations: [], instruction: "" };
}

export function defaultBoard(plan: Plan, formation: Formation): BoardInput {
  return { plan, name: plan === "A" ? "Plan A" : "Plan B", formation, notes: "", scenes: [baseScene(formation)], shared: false };
}

export function MatchdayManager({ fixtureId, players, initial, onSave }: {
  fixtureId: string;
  players: RosterPlayer[];
  initial: MatchdayInput;
  onSave: (v: MatchdayInput) => Promise<{ ok: boolean; error?: string }>;
}) {
  const [sel, setSel] = useState<Sel>(() => Object.fromEntries(initial.squad.filter((s) => s.role !== "OUT").map((s) => [s.playerId, s.role as Role])));
  const [captainId, setCaptainId] = useState<string | null>(initial.captainId);
  const [setPieces, setSetPieces] = useState(initial.setPieces);
  const [preMatchPlan, setPre] = useState(initial.preMatchPlan);
  const [tacticalNotes, setNotes] = useState(initial.tacticalNotes);
  const [squadShared, setShared] = useState(initial.squadShared);
  const [boards, setBoards] = useState<Partial<Record<Plan, BoardInput>>>(() => {
    const out: Partial<Record<Plan, BoardInput>> = {};
    for (const b of initial.boards) out[b.plan] = b;
    if (!out.A) out.A = defaultBoard("A", "4-3-3");
    return out;
  });
  const [preferred, setPreferred] = useState<Record<Plan, Record<string, string>>>(() => {
    const out: Record<Plan, Record<string, string>> = { A: {}, B: {} };
    const slotted = Object.fromEntries(initial.squad.filter((s) => s.slot && s.role === "STARTER").map((s) => [s.slot!, s.playerId]));
    out.A = slotted;
    return out;
  });
  const [plan, setPlan] = useState<Plan>("A");
  const [sceneIdx, setSceneIdx] = useState(0);
  const [noteText, setNoteText] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const byId = useMemo(() => new Map(players.map((p) => [p.id, p])), [players]);
  const boardPlayers = useMemo(() => new Map<string, BoardPlayer>(players.map((p) => [p.id, { id: p.id, label: p.lastName, number: p.number }])), [players]);
  const starters = players.filter((p) => sel[p.id] === "STARTER");
  const bench = players.filter((p) => sel[p.id] === "BENCH");
  const squad = [...starters, ...bench];

  const board = boards[plan] ?? boards.A!;
  const scene = board.scenes[Math.min(sceneIdx, board.scenes.length - 1)];
  const assignmentFor = (p: Plan) => assignToSlots((boards[p]?.formation ?? "4-3-3") as Formation, starters.map((s) => ({ id: s.id, position: s.position })), preferred[p]);
  const assignment = assignmentFor(plan);

  const setRole = (id: string, role: Role | "") => {
    setSel((prev) => {
      const next = { ...prev };
      if (role) next[id] = role; else delete next[id];
      return next;
    });
    if (!role && captainId === id) setCaptainId(null);
    setSetPieces((sp) => Object.fromEntries(Object.entries(sp).map(([k, v]) => [k, v === id && !role ? null : v])) as MatchdayInput["setPieces"]);
  };

  const autoPick = () => {
    const pool = players.filter((p) => p.status === "AVAILABLE" && p.response !== "NO");
    const xi = suggestStarters(board.formation as Formation, pool.map((p) => ({ id: p.id, position: p.position })));
    const rest = pool.filter((p) => !xi.includes(p.id)).slice(0, 7);
    const next: Sel = {};
    xi.forEach((id) => (next[id] = "STARTER"));
    rest.forEach((p) => (next[p.id] = "BENCH"));
    setSel(next);
    setPreferred({ A: {}, B: {} });
    setCaptainId(null);
  };

  const patchBoard = (patch: Partial<BoardInput>) => setBoards((b) => ({ ...b, [plan]: { ...board, ...patch } }));
  const patchScene = (patch: Partial<BoardScene>) => patchBoard({ scenes: board.scenes.map((s, i) => (i === sceneIdx ? { ...s, ...patch } : s)) });

  const changeFormation = (f: Formation) => {
    patchBoard({ formation: f, scenes: board.scenes.map((s) => ({ ...baseScene(f, s.name), annotations: s.annotations, instruction: s.instruction })) });
    setPreferred((p) => ({ ...p, [plan]: {} }));
  };

  const assignSlot = (slot: string, pid: string) => {
    setPreferred((p) => {
      const cur = Object.fromEntries(Object.entries(assignment).filter(([, v]) => v).map(([k, v]) => [k, v as string]));
      const next: Record<string, string> = { ...cur };
      for (const [k, v] of Object.entries(next)) if (v === pid) { next[k] = cur[slot] ?? ""; if (!next[k]) delete next[k]; }
      if (pid) next[slot] = pid; else delete next[slot];
      return { ...p, [plan]: next };
    });
  };

  const submit = () => {
    setMsg(null);
    const asg = assignmentFor("A");
    const slotOf = Object.fromEntries(Object.entries(asg).filter(([, v]) => v).map(([slot, pid]) => [pid as string, slot]));
    const payload: MatchdayInput = {
      preMatchPlan, tacticalNotes, captainId, squadShared, setPieces,
      squad: squad.map((p) => ({ playerId: p.id, role: sel[p.id], slot: sel[p.id] === "STARTER" ? slotOf[p.id] ?? null : null })),
      boards: (["A", "B"] as Plan[]).flatMap((pl) => {
        const b = boards[pl];
        if (!b) return [];
        const a = assignmentFor(pl);
        return [{ ...b, scenes: b.scenes.map((s) => ({ ...s, positions: s.positions.map((pos) => ({ ...pos, playerId: a[pos.slot] ?? null })) })) }];
      }),
    };
    start(async () => {
      const res = await onSave(payload);
      setMsg({ ok: res.ok, text: res.ok ? "Matchday saved" : res.error ?? "Could not save" });
    });
  };

  const squadOptions = squad.map((p) => <option key={p.id} value={p.id}>#{p.number} {p.lastName}</option>);

  return (
    <div className="space-y-6" data-fixture={fixtureId}>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <Card>
          <CardHeader
            title="Squad selection"
            description={`${starters.length}/11 starters · ${bench.length}/9 bench`}
            action={<Button type="button" variant="outline" size="sm" onClick={autoPick} data-testid="auto-pick"><Wand2 size={14} /> Suggest squad</Button>}
          />
          <div className="max-h-[640px] overflow-y-auto">
            <table className="w-full text-sm" data-testid="selection-table">
              <thead className="sticky top-0 bg-slate-50 text-left text-xs uppercase text-slate-500">
                <tr><th className="px-3 py-2">Player</th><th className="px-2 py-2">Status</th><th className="px-2 py-2">Reply</th><th className="px-2 py-2">Role</th><th className="px-2 py-2">C</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {players.map((p) => (
                  <tr key={p.id} className={blocked(p.status) ? "bg-red-50/50" : sel[p.id] ? "bg-brand-50/40" : ""}>
                    <td className="px-3 py-2"><span className="mr-1.5 tabular-nums text-slate-400">{p.number}</span><span className="font-medium">{p.firstName[0]}. {p.lastName}</span> <Badge>{p.position}</Badge></td>
                    <td className="px-2 py-2"><StatusBadge status={p.status} /></td>
                    <td className="px-2 py-2"><ResponseBadge status={p.response} /></td>
                    <td className="px-2 py-2">
                      <select aria-label={`Role for ${p.lastName}`} disabled={blocked(p.status)} value={sel[p.id] ?? ""} onChange={(e) => setRole(p.id, e.target.value as Role | "")} className="rounded border border-slate-300 bg-white px-1.5 py-1 text-xs">
                        <option value="">—</option><option value="STARTER">Starter</option><option value="BENCH">Bench</option>
                      </select>
                    </td>
                    <td className="px-2 py-2"><input type="radio" name="captain" aria-label={`Captain ${p.lastName}`} disabled={!sel[p.id]} checked={captainId === p.id} onChange={() => setCaptainId(p.id)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Tactics board" description="Drag players to adjust the shape. Switch between Plan A and Plan B." />
            <CardBody className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                {(["A", "B"] as Plan[]).map((p) => (
                  boards[p]
                    ? <button key={p} type="button" aria-pressed={plan === p} onClick={() => { setPlan(p); setSceneIdx(0); }} className={`rounded-md border px-3 py-1.5 text-sm ${plan === p ? "border-brand-700 bg-brand-50 text-brand-700" : "bg-white"}`}>Plan {p}</button>
                    : <button key={p} type="button" onClick={() => { setBoards((b) => ({ ...b, [p]: defaultBoard(p, "4-4-2") })); setPlan(p); setSceneIdx(0); }} className="rounded-md border border-dashed px-3 py-1.5 text-sm text-slate-500 hover:bg-slate-50"><Plus size={12} className="inline" /> Create Plan {p}</button>
                ))}
                <Select aria-label="Formation" value={board.formation} onChange={(e) => changeFormation(e.target.value as Formation)} className="w-auto">
                  {FORMATIONS.map((f) => <option key={f}>{f}</option>)}
                </Select>
                <label className="ml-auto flex items-center gap-1.5 text-xs text-slate-600"><input type="checkbox" checked={board.shared} onChange={(e) => patchBoard({ shared: e.target.checked })} /> Share with players</label>
              </div>

              <BoardPitch
                scene={scene}
                assignment={assignment}
                players={boardPlayers}
                onMove={(slot, x, y) => patchScene({ positions: scene.positions.map((p) => (p.slot === slot ? { ...p, x, y } : p)) })}
                onMoveAnnotation={(id, x, y) => patchScene({ annotations: scene.annotations.map((a) => (a.id === id ? { ...a, x, y } : a)) })}
              />

              <div className="flex flex-wrap items-center gap-2">
                {board.scenes.map((s, i) => (
                  <button key={i} type="button" onClick={() => setSceneIdx(i)} className={`rounded-full border px-3 py-1 text-xs ${i === sceneIdx ? "border-brand-700 bg-brand-50 text-brand-700" : "bg-white"}`}>{s.name}</button>
                ))}
                <Button type="button" size="sm" variant="ghost" onClick={() => { patchBoard({ scenes: [...board.scenes, { ...structuredClone(scene), name: `Scene ${board.scenes.length + 1}` }] }); setSceneIdx(board.scenes.length); }}><Plus size={12} /> Scene</Button>
                {board.scenes.length > 1 && <Button type="button" size="sm" variant="ghost" onClick={() => { patchBoard({ scenes: board.scenes.filter((_, i) => i !== sceneIdx) }); setSceneIdx(0); }}><Trash2 size={12} /></Button>}
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <Field label="Scene name"><Input value={scene.name} onChange={(e) => patchScene({ name: e.target.value })} /></Field>
                <Field label="Instruction for this scene"><Input value={scene.instruction} onChange={(e) => patchScene({ instruction: e.target.value })} placeholder="e.g. #8 steps into the half-space" /></Field>
              </div>
              <div className="flex gap-2">
                <Input value={noteText} onChange={(e) => setNoteText(e.target.value)} placeholder="Annotation text (e.g. Press here)" maxLength={40} />
                <Button type="button" variant="outline" onClick={() => { if (!noteText.trim()) return; patchScene({ annotations: [...scene.annotations, { id: uid("note"), text: noteText.trim(), x: 50, y: 10 }] }); setNoteText(""); }}>Add note</Button>
                {scene.annotations.length > 0 && <Button type="button" variant="ghost" onClick={() => patchScene({ annotations: [] })}>Clear</Button>}
              </div>
              <details className="text-sm">
                <summary className="cursor-pointer text-xs font-medium text-slate-600">Assign players to positions</summary>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {formationSlots(board.formation as Formation).map((s) => (
                    <label key={s.id} className="text-xs text-slate-500">{s.role}
                      <select className="mt-0.5 w-full rounded border border-slate-300 bg-white px-1 py-1 text-xs" value={assignment[s.id] ?? ""} onChange={(e) => assignSlot(s.id, e.target.value)}>
                        <option value="">—</option>
                        {starters.map((p) => <option key={p.id} value={p.id}>#{p.number} {p.lastName}</option>)}
                      </select>
                    </label>
                  ))}
                </div>
              </details>
            </CardBody>
          </Card>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Roles & set pieces" />
          <CardBody className="grid gap-3 sm:grid-cols-2">
            <Field label="Captain">
              <Select aria-label="Captain" value={captainId ?? ""} onChange={(e) => setCaptainId(e.target.value || null)}><option value="">—</option>{squadOptions}</Select>
            </Field>
            <div />
            {SET_PIECES.map((sp) => (
              <Field key={sp.key} label={sp.label}>
                <Select value={setPieces[sp.key] ?? ""} onChange={(e) => setSetPieces((p) => ({ ...p, [sp.key]: e.target.value || null }))}><option value="">—</option>{squadOptions}</Select>
              </Field>
            ))}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Pre-match plan & tactical notes" />
          <CardBody className="space-y-3">
            <Field label="Pre-match plan (timings, warm-up, team talk)"><Textarea rows={4} value={preMatchPlan} onChange={(e) => setPre(e.target.value)} /></Field>
            <Field label="Tactical notes"><Textarea rows={4} value={tacticalNotes} onChange={(e) => setNotes(e.target.value)} /></Field>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={squadShared} onChange={(e) => setShared(e.target.checked)} /> Publish call-ups to players</label>
            {byId.size === 0 && <p className="text-xs text-slate-500">No players in squad.</p>}
          </CardBody>
        </Card>
      </div>

      <div className="sticky bottom-4 flex items-center justify-end gap-3 rounded-xl border bg-white/95 p-3 shadow-card backdrop-blur">
        {msg && <span role="status" className={`text-sm ${msg.ok ? "text-emerald-700" : "text-red-600"}`}>{msg.text}</span>}
        <Button type="button" onClick={submit} disabled={pending} data-testid="save-matchday"><Save size={14} /> {pending ? "Saving…" : "Save matchday"}</Button>
      </div>
    </div>
  );
}
