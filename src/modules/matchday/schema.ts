import { z } from "zod";
import { FORMATIONS } from "./formations";

const coord = z.number().min(0).max(100);

export const boardSceneSchema = z.object({
  name: z.string().min(1).max(60),
  positions: z.array(z.object({ slot: z.string().max(10), playerId: z.string().nullable(), x: coord, y: coord })).max(11),
  annotations: z.array(z.object({ id: z.string(), text: z.string().max(140), x: coord, y: coord })).max(20).default([]),
  instruction: z.string().max(500).default(""),
});

export const boardSchema = z.object({
  plan: z.enum(["A", "B"]),
  name: z.string().min(1).max(60),
  formation: z.enum(FORMATIONS),
  notes: z.string().max(1500).default(""),
  scenes: z.array(boardSceneSchema).min(1).max(8),
  shared: z.boolean().default(false),
});

export const matchdaySchema = z
  .object({
    preMatchPlan: z.string().max(4000).default(""),
    tacticalNotes: z.string().max(4000).default(""),
    captainId: z.string().nullable(),
    squadShared: z.boolean().default(false),
    setPieces: z.object({
      penalties: z.string().nullable(),
      cornersLeft: z.string().nullable(),
      cornersRight: z.string().nullable(),
      freeKicksDirect: z.string().nullable(),
      freeKicksWide: z.string().nullable(),
      throwIns: z.string().nullable(),
    }),
    squad: z.array(z.object({ playerId: z.string(), role: z.enum(["STARTER", "BENCH", "OUT"]), slot: z.string().nullable() })).max(40),
    boards: z.array(boardSchema).max(2),
  })
  .superRefine((v, ctx) => {
    const starters = v.squad.filter((s) => s.role === "STARTER").length;
    const bench = v.squad.filter((s) => s.role === "BENCH").length;
    if (starters > 11) ctx.addIssue({ code: "custom", message: "A starting XI can have at most 11 players." });
    if (bench > 9) ctx.addIssue({ code: "custom", message: "The bench can have at most 9 players." });
    if (v.captainId && !v.squad.some((s) => s.playerId === v.captainId && s.role !== "OUT")) {
      ctx.addIssue({ code: "custom", message: "The captain must be in the matchday squad." });
    }
    const ids = v.squad.map((s) => s.playerId);
    if (new Set(ids).size !== ids.length) ctx.addIssue({ code: "custom", message: "Duplicate player in squad." });
  });

export type MatchdayInput = z.infer<typeof matchdaySchema>;
export type BoardInput = z.infer<typeof boardSchema>;
export type BoardScene = z.infer<typeof boardSceneSchema>;
