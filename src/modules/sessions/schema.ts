import { z } from "zod";

export const blockInputSchema = z.object({
  name: z.string().trim().min(1).max(100),
  phase: z.string().max(40).default("Main"),
  objective: z.string().max(400).default(""),
  description: z.string().max(1500).default(""),
  durationMin: z.number().int().min(1).max(180),
  intensity: z.enum(["LOW", "MEDIUM", "HIGH", "MAX"]),
  pitchArea: z.string().max(60).default(""),
  playerCount: z.number().int().min(1).max(40),
  equipment: z.array(z.string().max(60)).max(20),
  coachingPoints: z.array(z.string().max(200)).max(12),
  transitionNote: z.string().max(300).default(""),
});

export const sessionInputSchema = z.object({
  title: z.string().trim().min(1).max(120),
  objective: z.string().max(600).default(""),
  levelTag: z.string().max(40).default("Senior"),
  scheduledAt: z.string().nullable(),
  durationMin: z.number().int().min(5).max(300),
  status: z.enum(["DRAFT", "PLANNED", "COMPLETED", "CANCELLED"]),
  isTemplate: z.boolean(),
  sharedWithPlayers: z.boolean(),
  tags: z.array(z.string().max(40)).max(12),
  equipment: z.array(z.string().max(60)).max(30),
  coachingPoints: z.array(z.string().max(200)).max(20),
  playerNotes: z.string().max(3000),
  staffNotes: z.string().max(3000),
  blocks: z.array(blockInputSchema).max(20),
});

export type SessionInput = z.infer<typeof sessionInputSchema>;
export type BlockInput = z.infer<typeof blockInputSchema>;

export const TACTICAL_TAGS = [
  "pressing", "transition", "build-up", "finishing", "defending set pieces",
  "attacking set pieces", "shape work", "recovery",
] as const;
