import { z } from "zod";

export const ENTITY_KINDS = ["player", "cone", "pole", "goal", "minigoal", "ball", "zone"] as const;
export type EntityKind = (typeof ENTITY_KINDS)[number];

const coord = z.number().min(0).max(100);

export const entitySchema = z.object({
  id: z.string().min(1),
  kind: z.enum(ENTITY_KINDS),
  side: z.enum(["home", "away", "neutral"]).default("neutral"),
  label: z.string().max(24).optional(),
  x: coord,
  y: coord,
  w: z.number().min(2).max(100).optional(),
  h: z.number().min(2).max(100).optional(),
});

export const keyframeSchema = z.object({ t: z.number().min(0).max(600_000), x: coord, y: coord });

export const trackSchema = z.object({
  entityId: z.string().min(1),
  keyframes: z.array(keyframeSchema).max(60),
});

export const arrowSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(["run", "pass", "dribble"]).default("run"),
  from: z.object({ x: coord, y: coord }),
  to: z.object({ x: coord, y: coord }),
});

export const PITCH_VARIANTS = ["full", "half", "small"] as const;

export const sceneSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(80),
  caption: z.string().max(300).default(""),
  pitch: z.enum(PITCH_VARIANTS).default("half"),
  durationMs: z.number().int().min(1000).max(600_000),
  transition: z.enum(["cut", "fade"]).default("fade"),
  entities: z.array(entitySchema).max(80),
  tracks: z.array(trackSchema).max(80),
  arrows: z.array(arrowSchema).max(40).default([]),
});

export const scenesSchema = z.array(sceneSchema).max(30);

export type Entity = z.infer<typeof entitySchema>;
export type Keyframe = z.infer<typeof keyframeSchema>;
export type Track = z.infer<typeof trackSchema>;
export type Arrow = z.infer<typeof arrowSchema>;
export type Scene = z.infer<typeof sceneSchema>;
