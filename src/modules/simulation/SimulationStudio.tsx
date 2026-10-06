"use client";

import { useRef, useState, useTransition, type PointerEvent } from "react";
import { ArrowUpRight, Copy, Eraser, MousePointer2, Route, Save, Trash2, ChevronUp, ChevronDown, Plus } from "lucide-react";
import { distance, sceneDuration, trackEnd, travelMs, uid } from "./engine";
import { PITCH_VARIANTS, type Entity, type EntityKind, type Scene } from "./schema";
import { Pitch, SceneLayer, pointerToPitch } from "./Pitch";
import { SimulationPlayer } from "./SimulationPlayer";
import { TEMPLATE_KEYS, TEMPLATE_LABELS, buildTemplateScenes, type TemplateKey } from "./templates";

type Mode = "select" | "path" | "arrow";

const PALETTE: { kind: EntityKind; side?: Entity["side"]; label: string }[] = [
  { kind: "player", side: "home", label: "Player (blue)" },
  { kind: "player", side: "away", label: "Player (red)" },
  { kind: "cone", label: "Cone" },
  { kind: "pole", label: "Pole" },
  { kind: "goal", label: "Goal" },
  { kind: "minigoal", label: "Mini-goal" },
  { kind: "zone", label: "Zone" },
  { kind: "ball", label: "Ball" },
];

const inputCls = "w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm focus:border-brand-600 focus:outline-none focus:ring-1 focus:ring-brand-600";

function blankScene(n: number): Scene {
  return {
    id: uid("scene"), name: `Scene ${n}`, caption: "", pitch: "half", durationMs: 6000, transition: "fade",
    entities: [{ id: "ball", kind: "ball", side: "neutral", x: 50, y: 50 }], tracks: [], arrows: [],
  };
}

export function SimulationStudio({
  initialScenes,
  onSave,
}: {
  initialScenes: Scene[];
  onSave: (scenes: Scene[]) => Promise<{ ok: boolean; error?: string }>;
}) {
  const [scenes, setScenes] = useState<Scene[]>(initialScenes.length ? initialScenes : [blankScene(1)]);
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>("select");
  const [pendingArrow, setPendingArrow] = useState<{ x: number; y: number } | null>(null);
  const [status, setStatus] = useState<string>("");
  const [dirty, setDirty] = useState(false);
  const [pending, start] = useTransition();
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef<string | null>(null);

  const scene = scenes[Math.min(idx, scenes.length - 1)];
  const entity = scene.entities.find((e) => e.id === selected) ?? null;

  const updateScene = (fn: (s: Scene) => Scene) => {
    setScenes((all) => all.map((s, i) => (i === idx ? fn(s) : s)));
    setDirty(true);
  };
  const updateEntity = (id: string, patch: Partial<Entity>) =>
    updateScene((s) => ({ ...s, entities: s.entities.map((e) => (e.id === id ? { ...e, ...patch } : e)) }));

  function addEntity(kind: EntityKind, side: Entity["side"] = "neutral") {
    if (kind === "ball" && scene.entities.some((e) => e.kind === "ball")) {
      setSelected("ball");
      return;
    }
    const n = scene.entities.filter((e) => e.kind === kind && e.side === side).length + 1;
    const e: Entity = {
      id: kind === "ball" ? "ball" : uid(kind), kind, side, x: 50, y: 50,
      label: kind === "player" ? String(n) : kind === "zone" ? "Zone" : undefined,
      ...(kind === "zone" ? { w: 30, h: 30, x: 35, y: 35 } : {}),
    };
    updateScene((s) => ({ ...s, entities: [...s.entities, e] }));
    setSelected(e.id);
    setMode("select");
  }

  function removeEntity(id: string) {
    updateScene((s) => ({
      ...s,
      entities: s.entities.filter((e) => e.id !== id),
      tracks: s.tracks.filter((t) => t.entityId !== id),
    }));
    setSelected(null);
  }

  function onEntityDown(ev: PointerEvent<SVGGElement>, e: Entity) {
    ev.stopPropagation();
    setSelected(e.id);
    if (mode === "select") {
      dragging.current = e.id;
      svgRef.current?.setPointerCapture(ev.pointerId);
    }
  }

  function onPitchDown(ev: PointerEvent<SVGSVGElement>) {
    if (!svgRef.current) return;
    const p = pointerToPitch(svgRef.current, ev, scene.pitch);
    if (mode === "select") {
      setSelected(null);
    } else if (mode === "path" && entity) {
      updateScene((s) => {
        const tr = s.tracks.find((t) => t.entityId === entity.id);
        const prev = tr && tr.keyframes.length ? [...tr.keyframes].sort((a, b) => a.t - b.t).at(-1)! : { t: 0, x: entity.x, y: entity.y };
        const kf = { t: prev.t + travelMs(distance(prev, p)), x: round(p.x), y: round(p.y) };
        const tracks = tr
          ? s.tracks.map((t) => (t.entityId === entity.id ? { ...t, keyframes: [...t.keyframes, kf] } : t))
          : [...s.tracks, { entityId: entity.id, keyframes: [kf] }];
        return { ...s, tracks };
      });
    } else if (mode === "arrow") {
      if (!pendingArrow) setPendingArrow(p);
      else {
        updateScene((s) => ({
          ...s,
          arrows: [...s.arrows, { id: uid("arrow"), kind: "run", from: { x: round(pendingArrow.x), y: round(pendingArrow.y) }, to: { x: round(p.x), y: round(p.y) } }],
        }));
        setPendingArrow(null);
      }
    }
  }

  function onMove(ev: PointerEvent<SVGSVGElement>) {
    if (!dragging.current || !svgRef.current) return;
    const p = pointerToPitch(svgRef.current, ev, scene.pitch);
    updateEntity(dragging.current, { x: round(p.x), y: round(p.y) });
  }
  const onUp = () => { dragging.current = null; };

  function save() {
    setStatus("");
    start(async () => {
      const finalScenes = scenes.map((s) => ({ ...s, durationMs: sceneDuration(s) }));
      const res = await onSave(finalScenes);
      setStatus(res.ok ? "Saved" : res.error ?? "Could not save");
      if (res.ok) setDirty(false);
    });
  }

  const move = (from: number, to: number) => {
    if (to < 0 || to >= scenes.length) return;
    const next = [...scenes];
    const [s] = next.splice(from, 1);
    next.splice(to, 0, s);
    setScenes(next);
    setIdx(to);
    setDirty(true);
  };

  const track = scene.tracks.find((t) => t.entityId === selected);

  return (
    <div className="grid gap-4 xl:grid-cols-[220px_minmax(0,1fr)_280px]">
      {/* Scenes + palette */}
      <div className="space-y-4">
        <section className="rounded-xl border bg-white p-3 shadow-card">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Scenes</h3>
          <ol className="space-y-1" data-testid="scene-list">
            {scenes.map((s, i) => (
              <li key={s.id + i}>
                <button
                  type="button"
                  onClick={() => { setIdx(i); setSelected(null); setPendingArrow(null); }}
                  className={`flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-sm ${i === idx ? "bg-brand-50 font-medium text-brand-700" : "hover:bg-slate-50"}`}
                >
                  <span className="truncate">{i + 1}. {s.name}</span>
                  <span className="text-[10px] text-slate-400">{(sceneDuration(s) / 1000).toFixed(0)}s</span>
                </button>
              </li>
            ))}
          </ol>
          <div className="mt-2 flex flex-wrap gap-1">
            <IconBtn label="Add scene" onClick={() => { setScenes([...scenes, blankScene(scenes.length + 1)]); setIdx(scenes.length); setDirty(true); }}><Plus size={14} /></IconBtn>
            <IconBtn label="Duplicate scene" onClick={() => { const c = { ...structuredClone(scene), id: uid("scene"), name: `${scene.name} (copy)` }; setScenes([...scenes.slice(0, idx + 1), c, ...scenes.slice(idx + 1)]); setIdx(idx + 1); setDirty(true); }}><Copy size={14} /></IconBtn>
            <IconBtn label="Move scene up" onClick={() => move(idx, idx - 1)}><ChevronUp size={14} /></IconBtn>
            <IconBtn label="Move scene down" onClick={() => move(idx, idx + 1)}><ChevronDown size={14} /></IconBtn>
            <IconBtn label="Delete scene" onClick={() => { if (scenes.length > 1) { setScenes(scenes.filter((_, i) => i !== idx)); setIdx(Math.max(0, idx - 1)); setDirty(true); } }}><Trash2 size={14} /></IconBtn>
          </div>
          <label className="mt-3 block text-xs text-slate-500">
            Load drill template
            <select
              className={`${inputCls} mt-1`}
              value=""
              onChange={(e) => {
                const key = e.target.value as TemplateKey;
                if (!key) return;
                const added = buildTemplateScenes(key).map((s) => ({ ...s, id: uid("scene") }));
                setScenes([...scenes, ...added]);
                setIdx(scenes.length);
                setDirty(true);
              }}
            >
              <option value="">Select…</option>
              {TEMPLATE_KEYS.map((k) => <option key={k} value={k}>{TEMPLATE_LABELS[k]}</option>)}
            </select>
          </label>
        </section>

        <section className="rounded-xl border bg-white p-3 shadow-card">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Add to pitch</h3>
          <div className="grid grid-cols-2 gap-1.5">
            {PALETTE.map((p) => (
              <button key={p.label} type="button" onClick={() => addEntity(p.kind, p.side)} className="rounded-md border px-2 py-1.5 text-xs hover:bg-slate-50" data-testid={`add-${p.kind}${p.side ? "-" + p.side : ""}`}>
                {p.label}
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Canvas */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <ModeBtn active={mode === "select"} onClick={() => { setMode("select"); setPendingArrow(null); }} icon={<MousePointer2 size={14} />}>Move</ModeBtn>
          <ModeBtn active={mode === "path"} onClick={() => setMode("path")} icon={<Route size={14} />}>Movement path</ModeBtn>
          <ModeBtn active={mode === "arrow"} onClick={() => setMode("arrow")} icon={<ArrowUpRight size={14} />}>Arrow</ModeBtn>
          <span className="text-xs text-slate-500">
            {mode === "select" && "Drag players and equipment to position them."}
            {mode === "path" && (entity ? `Click the pitch to add waypoints for ${entity.label ?? entity.kind}.` : "Select a player or the ball first, then click the pitch.")}
            {mode === "arrow" && (pendingArrow ? "Click the arrow end point." : "Click the arrow start point.")}
          </span>
          <div className="ml-auto flex items-center gap-2">
            {status && <span className="text-xs text-slate-500" role="status">{status}</span>}
            <button type="button" onClick={save} disabled={pending} data-testid="save-simulation" className="inline-flex items-center gap-1.5 rounded-md bg-brand-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60">
              <Save size={14} /> {pending ? "Saving…" : dirty ? "Save simulation" : "Saved"}
            </button>
          </div>
        </div>

        <div className="rounded-xl bg-ink p-2 shadow-card">
          <Pitch variant={scene.pitch} svgRef={svgRef} onPointerDown={onPitchDown} onPointerMove={onMove} onPointerUp={onUp} cursor={mode === "select" ? "default" : "crosshair"}>
            <SceneLayer variant={scene.pitch} entities={scene.entities} arrows={scene.arrows} tracks={scene.tracks} showPaths selectedId={selected} onEntityPointerDown={onEntityDown} />
          </Pitch>
        </div>

        <section>
          <h3 className="mb-2 text-sm font-semibold text-slate-700">Preview sequence</h3>
          <SimulationPlayer scenes={scenes} />
        </section>
      </div>

      {/* Inspector */}
      <div className="space-y-4">
        <section className="space-y-2 rounded-xl border bg-white p-3 shadow-card">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Scene</h3>
          <label className="block text-xs text-slate-500">Name
            <input className={inputCls} value={scene.name} onChange={(e) => updateScene((s) => ({ ...s, name: e.target.value }))} aria-label="Scene name" />
          </label>
          <label className="block text-xs text-slate-500">Coaching caption
            <textarea className={inputCls} rows={3} value={scene.caption} onChange={(e) => updateScene((s) => ({ ...s, caption: e.target.value }))} />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block text-xs text-slate-500">Pitch
              <select className={inputCls} value={scene.pitch} onChange={(e) => updateScene((s) => ({ ...s, pitch: e.target.value as Scene["pitch"] }))}>
                {PITCH_VARIANTS.map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
            </label>
            <label className="block text-xs text-slate-500">Transition
              <select className={inputCls} value={scene.transition} onChange={(e) => updateScene((s) => ({ ...s, transition: e.target.value as Scene["transition"] }))}>
                <option value="fade">Fade</option>
                <option value="cut">Cut</option>
              </select>
            </label>
          </div>
          <label className="block text-xs text-slate-500">Min. duration (s)
            <input type="number" min={1} max={600} className={inputCls} value={Math.round(scene.durationMs / 1000)} onChange={(e) => updateScene((s) => ({ ...s, durationMs: Math.max(1, Number(e.target.value) || 1) * 1000 }))} />
          </label>
        </section>

        <section className="space-y-2 rounded-xl border bg-white p-3 shadow-card">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Selection</h3>
          {entity ? (
            <>
              <p className="text-sm font-medium capitalize">{entity.kind}{entity.kind === "player" ? ` · ${entity.side}` : ""}</p>
              {(entity.kind === "player" || entity.kind === "zone" || entity.kind === "goal" || entity.kind === "minigoal") && (
                <label className="block text-xs text-slate-500">Label
                  <input className={inputCls} value={entity.label ?? ""} maxLength={24} onChange={(e) => updateEntity(entity.id, { label: e.target.value })} />
                </label>
              )}
              {entity.kind === "zone" && (
                <div className="grid grid-cols-2 gap-2">
                  <label className="block text-xs text-slate-500">Width %
                    <input type="number" min={2} max={100} className={inputCls} value={entity.w ?? 20} onChange={(e) => updateEntity(entity.id, { w: clamp(Number(e.target.value), 2, 100) })} />
                  </label>
                  <label className="block text-xs text-slate-500">Height %
                    <input type="number" min={2} max={100} className={inputCls} value={entity.h ?? 20} onChange={(e) => updateEntity(entity.id, { h: clamp(Number(e.target.value), 2, 100) })} />
                  </label>
                </div>
              )}
              {entity.kind !== "zone" && (
                <p className="text-xs text-slate-500">
                  {track?.keyframes.length ? `${track.keyframes.length} waypoint(s), ${(trackEnd(track) / 1000).toFixed(1)}s` : "No movement path"}
                </p>
              )}
              <div className="flex gap-2">
                <button type="button" onClick={() => updateScene((s) => ({ ...s, tracks: s.tracks.filter((t) => t.entityId !== entity.id) }))} className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs hover:bg-slate-50"><Eraser size={12} /> Clear path</button>
                <button type="button" onClick={() => removeEntity(entity.id)} className="inline-flex items-center gap-1 rounded-md border border-red-200 px-2 py-1 text-xs text-red-700 hover:bg-red-50"><Trash2 size={12} /> Delete</button>
              </div>
            </>
          ) : (
            <p className="text-xs text-slate-500">Select an element on the pitch.</p>
          )}
          {scene.arrows.length > 0 && (
            <button type="button" onClick={() => updateScene((s) => ({ ...s, arrows: [] }))} className="text-xs text-slate-500 underline">Remove all arrows ({scene.arrows.length})</button>
          )}
        </section>
      </div>
    </div>
  );
}

const round = (n: number) => Math.round(n * 10) / 10;
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n || a));

function IconBtn({ children, label, onClick }: { children: React.ReactNode; label: string; onClick: () => void }) {
  return <button type="button" title={label} aria-label={label} onClick={onClick} className="rounded-md border p-1.5 hover:bg-slate-50">{children}</button>;
}

function ModeBtn({ active, onClick, icon, children }: { active: boolean; onClick: () => void; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active} className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm ${active ? "border-brand-700 bg-brand-50 text-brand-700" : "bg-white hover:bg-slate-50"}`}>
      {icon} {children}
    </button>
  );
}
