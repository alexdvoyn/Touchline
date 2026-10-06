import { z } from "zod";
import { TEMPLATE_KEYS } from "@/modules/simulation/templates";

export const TAGS = [
  "pressing", "transition", "build-up", "finishing", "defending set pieces",
  "attacking set pieces", "shape work", "recovery",
] as const;

export const draftBlockSchema = z.object({
  name: z.string().min(1).max(100),
  phase: z.string().max(40).default("Main"),
  objective: z.string().max(400).default(""),
  description: z.string().max(1500).default(""),
  durationMin: z.number().int().min(1).max(90),
  intensity: z.enum(["LOW", "MEDIUM", "HIGH", "MAX"]).default("MEDIUM"),
  pitchArea: z.string().max(60).default("Half pitch"),
  playerCount: z.number().int().min(1).max(30).default(12),
  equipment: z.array(z.string().max(60)).max(15).default([]),
  coachingPoints: z.array(z.string().max(200)).max(8).default([]),
  transitionNote: z.string().max(300).default(""),
});

export const sessionDraftSchema = z.object({
  title: z.string().min(1).max(120),
  objective: z.string().max(600).default(""),
  levelTag: z.string().max(40).default("Senior"),
  durationMin: z.number().int().min(15).max(240),
  tags: z.array(z.string().max(40)).max(8).default([]),
  equipment: z.array(z.string().max(60)).max(30).default([]),
  coachingPoints: z.array(z.string().max(200)).max(12).default([]),
  playerNotes: z.string().max(1500).default(""),
  staffNotes: z.string().max(1500).default(""),
  blocks: z.array(draftBlockSchema).min(1).max(12),
  storyboard: z
    .array(z.object({ blockIndex: z.number().int().min(0), template: z.enum(TEMPLATE_KEYS as [string, ...string[]]), caption: z.string().max(300).default("") }))
    .max(12)
    .default([]),
});

export type SessionDraft = z.infer<typeof sessionDraftSchema>;
export type DraftBlock = z.infer<typeof draftBlockSchema>;

export interface SessionBrief {
  prompt: string;
  /** Players currently available in the squad (from squad status), if known. */
  availablePlayers?: number;
}

/** Provider-agnostic contract. Implement this to add Anthropic, Azure OpenAI, local models, etc. */
export interface AIProvider {
  readonly name: string;
  generateSessionDraft(brief: SessionBrief): Promise<SessionDraft>;
}
