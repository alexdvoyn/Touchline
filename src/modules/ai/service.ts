import { env } from "@/lib/env";
import { MockProvider } from "./mock-provider";
import { OpenAICompatibleProvider } from "./openai-provider";
import { sessionDraftSchema, type AIProvider, type SessionBrief, type SessionDraft } from "./types";

export function getProvider(): AIProvider {
  if (env.aiProvider() === "openai" && env.openaiKey()) return new OpenAICompatibleProvider();
  return new MockProvider();
}

/** Keeps block durations consistent with the session duration whatever the provider returned. */
export function normaliseDraft(draft: SessionDraft): SessionDraft {
  const sum = draft.blocks.reduce((s, b) => s + b.durationMin, 0);
  if (sum === draft.durationMin || sum === 0) return draft;
  const factor = draft.durationMin / sum;
  const blocks = draft.blocks.map((b) => ({ ...b, durationMin: Math.max(1, Math.round(b.durationMin * factor)) }));
  const fix = draft.durationMin - blocks.reduce((s, b) => s + b.durationMin, 0);
  const longest = blocks.reduce((m, b, i) => (b.durationMin > blocks[m].durationMin ? i : m), 0);
  blocks[longest].durationMin = Math.max(1, blocks[longest].durationMin + fix);
  return { ...draft, blocks };
}

export interface GenerationResult {
  draft: SessionDraft;
  provider: string;
  fallbackReason?: string;
}

/** AI assists: output is always validated and saved as an editable DRAFT. Falls back to the offline mock on any failure. */
export async function generateSessionDraft(brief: SessionBrief): Promise<GenerationResult> {
  const provider = getProvider();
  try {
    const draft = sessionDraftSchema.parse(await provider.generateSessionDraft(brief));
    return { draft: normaliseDraft(draft), provider: provider.name };
  } catch (err) {
    if (provider.name === "mock") throw err;
    const fallback = await new MockProvider().generateSessionDraft(brief);
    return { draft: normaliseDraft(fallback), provider: "mock", fallbackReason: err instanceof Error ? err.message : "AI provider failed" };
  }
}
