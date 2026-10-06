import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 60_000,
  retries: 0,
  workers: 1,
  use: { baseURL: "http://localhost:3210", trace: "retain-on-failure" },
  webServer: {
    command: "npm run build && npx next start -p 3210",
    url: "http://localhost:3210/login",
    reuseExistingServer: true,
    timeout: 240_000,
    env: { INSECURE_COOKIES: "1" },
  },
});
