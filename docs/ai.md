# AI integration

`src/modules/ai` exposes one contract, `AIProvider.generateSessionDraft(brief)`, returning a Zod-validated `SessionDraft` (blocks, objectives, equipment, timings, tags and storyboard hints).

| `AI_PROVIDER` | Behaviour |
| --- | --- |
| `mock` (default) | Deterministic local generator. No key needed. Parses player count, minutes, pitch size, focus tags, returning players and conditioned games. |
| `openai` | Any OpenAI-compatible chat-completions endpoint. Needs `OPENAI_API_KEY`; optionally `OPENAI_BASE_URL` and `OPENAI_MODEL`. |

If the provider fails, errors, or returns invalid output, `service.ts` falls back to the mock provider and normalises durations so blocks sum to the requested time. AI only creates a draft; the coach edits everything in the normal session editor before saving.

To add a provider (Azure, Anthropic, local models) implement `AIProvider` and register it in `service.ts`.
