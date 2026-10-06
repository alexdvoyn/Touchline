import { env } from "@/lib/env";
import { TEMPLATE_KEYS } from "@/modules/simulation/templates";
import { TAGS, sessionDraftSchema, type AIProvider, type SessionBrief, type SessionDraft } from "./types";

const SYSTEM_PROMPT = `You are an assistant for a football (soccer) coach. Create a practical training session plan from the coach's brief.
Respond with ONLY a JSON object with this shape:
{"title":string,"objective":string,"levelTag":string,"durationMin":number,"tags":string[],"equipment":string[],"coachingPoints":string[],"playerNotes":string,"staffNotes":string,
"blocks":[{"name":string,"phase":"Warm-up"|"Main"|"Game"|"Cool-down","objective":string,"description":string,"durationMin":number,"intensity":"LOW"|"MEDIUM"|"HIGH"|"MAX","pitchArea":string,"playerCount":number,"equipment":string[],"coachingPoints":string[],"transitionNote":string}],
"storyboard":[{"blockIndex":number,"template":one of ${JSON.stringify(TEMPLATE_KEYS)},"caption":string}]}
Rules: block durations must sum to the total duration. tags must come from ${JSON.stringify(TAGS)}. Respect injury/return-to-play constraints by reducing intensity for those players. Keep it realistic for adult competitive amateur/semi-pro football.`;

/** Works with any OpenAI-compatible chat completions API (OpenAI, Azure gateway, Ollama, vLLM, ...). */
export class OpenAICompatibleProvider implements AIProvider {
  readonly name = "openai";

  async generateSessionDraft(brief: SessionBrief): Promise<SessionDraft> {
    const res = await fetch(`${env.openaiBaseUrl().replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + env.openaiKey() },
      body: JSON.stringify({
        model: env.openaiModel(),
        temperature: 0.4,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: `${brief.prompt}${brief.availablePlayers ? `\n(Squad currently has ${brief.availablePlayers} available players.)` : ""}` },
        ],
      }),
      signal: AbortSignal.timeout(45_000),
    });
    if (!res.ok) throw new Error(`AI provider responded ${res.status}`);
    const json = await res.json();
    const content: string | undefined = json?.choices?.[0]?.message?.content;
    if (!content) throw new Error("AI provider returned no content");
    return sessionDraftSchema.parse(JSON.parse(content));
  }
}
