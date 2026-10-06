export const env = {
  authSecret: () => process.env.AUTH_SECRET ?? "dev-only-insecure-secret-change-me-please-32chars",
  aiProvider: () => (process.env.AI_PROVIDER ?? "mock").toLowerCase(),
  openaiKey: () => process.env.OPENAI_API_KEY ?? "",
  openaiBaseUrl: () => process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1",
  openaiModel: () => process.env.OPENAI_MODEL ?? "gpt-4o-mini",
};
