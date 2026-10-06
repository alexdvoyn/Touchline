import type { Arrow, Entity, Keyframe, Scene, Track } from "./schema";

/**
 * Simulation engine: pure, deterministic, framework-free.
 * A Scene stores entity start positions plus optional per-entity tracks (waypoints with
 * timestamps relative to the scene start). The engine samples positions at any time `t`,
 * and concatenates scenes into one timeline so the UI only has to drive a single clock.
 */

export const FADE_MS = 350;

export function easeInOut(p: number): number {
  return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
}

export function trackEnd(track: Track | undefined): number {
  if (!track || track.keyframes.length === 0) return 0;
  return Math.max(...track.keyframes.map((k) => k.t));
}

/** Position of an entity at local time `t` (ms). Entity x/y is the implicit keyframe at t=0. */
export function positionAt(entity: Pick<Entity, "x" | "y">, track: Track | undefined, t: number): { x: number; y: number } {
  const pts: Keyframe[] = [{ t: 0, x: entity.x, y: entity.y }];
  if (track) pts.push(...[...track.keyframes].filter((k) => k.t > 0).sort((a, b) => a.t - b.t));
  if (t <= 0 || pts.length === 1) return { x: pts[0].x, y: pts[0].y };
  const last = pts[pts.length - 1];
  if (t >= last.t) return { x: last.x, y: last.y };
  for (let i = 1; i < pts.length; i++) {
    if (t <= pts[i].t) {
      const a = pts[i - 1];
      const b = pts[i];
      const p = easeInOut((t - a.t) / (b.t - a.t));
      return { x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p };
    }
  }
  return { x: last.x, y: last.y };
}

export function sceneDuration(scene: Scene): number {
  const longestTrack = Math.max(0, ...scene.tracks.map((t) => trackEnd(t)));
  return Math.max(scene.durationMs, longestTrack);
}

export function totalDuration(scenes: Scene[]): number {
  return scenes.reduce((sum, s) => sum + sceneDuration(s), 0);
}

/** Start offset (ms) of each scene on the global timeline. */
export function sceneOffsets(scenes: Scene[]): number[] {
  const out: number[] = [];
  let acc = 0;
  for (const s of scenes) {
    out.push(acc);
    acc += sceneDuration(s);
  }
  return out;
}

export interface Frame {
  sceneIndex: number;
  localT: number;
  opacity: number;
  entities: (Entity & { x: number; y: number })[];
  arrows: Arrow[];
}

export function frameAt(scenes: Scene[], t: number): Frame | null {
  if (scenes.length === 0) return null;
  const offsets = sceneOffsets(scenes);
  const total = totalDuration(scenes);
  const clamped = Math.min(Math.max(t, 0), total);
  let idx = scenes.length - 1;
  for (let i = 0; i < scenes.length; i++) {
    if (clamped < offsets[i] + sceneDuration(scenes[i])) {
      idx = i;
      break;
    }
  }
  const scene = scenes[idx];
  const localT = clamped - offsets[idx];
  const dur = sceneDuration(scene);
  let opacity = 1;
  if (scene.transition === "fade") {
    if (idx > 0 && localT < FADE_MS) opacity = 0.35 + 0.65 * (localT / FADE_MS);
    else if (idx < scenes.length - 1 && dur - localT < FADE_MS) opacity = 0.35 + 0.65 * ((dur - localT) / FADE_MS);
  }
  const trackById = new Map(scene.tracks.map((tr) => [tr.entityId, tr]));
  return {
    sceneIndex: idx,
    localT,
    opacity,
    arrows: scene.arrows,
    entities: scene.entities.map((e) => ({ ...e, ...positionAt(e, trackById.get(e.id), localT) })),
  };
}

/** Distance in pitch percent units. */
export function distance(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Duration needed to travel `d` percent-units at a given pace (ms per unit). */
export function travelMs(d: number, msPerUnit = 90): number {
  return Math.max(400, Math.round(d * msPerUnit));
}

let counter = 0;
export function uid(prefix = "e"): string {
  counter += 1;
  return `${prefix}_${Date.now().toString(36)}${counter.toString(36)}${Math.random().toString(36).slice(2, 5)}`;
}
