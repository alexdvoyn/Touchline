import { describe, expect, it } from "vitest";
import { buildMockDraft, parseBrief } from "@/modules/ai/mock-provider";
import { sessionDraftSchema } from "@/modules/ai/types";

const prompt =
  "I have 16 players, 90 minutes, small pitch, focus on pressing and finishing, 2 players returning from injury, end with a conditioned game";

describe("mock AI provider", () => {
  it("parses the brief", () => {
    const p = parseBrief({ prompt });
    expect(p.players).toBe(16);
    expect(p.minutes).toBe(90);
    expect(p.pitch).toBe("small");
    expect(p.tags).toEqual(expect.arrayContaining(["pressing", "finishing"]));
    expect(p.conditionedGame).toBe(true);
  });

  it("builds a valid draft whose blocks fill the requested time", () => {
    const draft = buildMockDraft({ prompt });
    expect(sessionDraftSchema.safeParse(draft).success).toBe(true);
    expect(draft.blocks.reduce((n, b) => n + b.durationMin, 0)).toBe(90);
  });
});
