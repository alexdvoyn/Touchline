import { expect, test } from "@playwright/test";

test("coach happy path: sign in, update squad, generate session, preview simulation, matchday squad", async ({ page }) => {
  // sign in
  await page.goto("/login");
  await page.getByLabel("Email").fill("coach@liffeyrovers.test");
  await page.getByLabel("Password").fill("touchline123");
  await page.getByRole("button", { name: /sign in/i }).click();

  // seeded club loads
  await expect(page).toHaveURL(/dashboard/);
  await expect(page.getByText("Liffey Rovers").first()).toBeVisible();
  await expect(page.getByTestId("stat-available-value")).toBeVisible();

  // mark a player unavailable
  await page.goto("/squad");
  const form = page.getByTestId("status-form-Healy");
  await form.getByLabel("Status for Healy").selectOption("UNAVAILABLE");
  await form.getByLabel("Note for Healy").fill("Work commitment");
  await form.getByRole("button", { name: "Update" }).click();
  await expect(page.getByTestId("status-Healy")).toContainText(/unavailable/i);

  // generate a training session with the AI assistant (mock provider)
  await page.goto("/sessions/new");
  await page.getByTestId("ai-prompt").fill(
    "I have 16 players, 90 minutes, small pitch, focus on pressing and finishing, 2 players returning from injury, end with a conditioned game",
  );
  await page.getByTestId("generate-session").click();
  await page.waitForURL(/\/sessions\/[^/]+$/, { timeout: 30_000 });

  // preview the simulation
  const player = page.getByTestId("simulation-player");
  await expect(player).toBeVisible();
  await player.getByRole("button", { name: "Play" }).click();
  await expect(page.getByTestId("sim-clock").first()).not.toContainText(/^0\.0s/, { timeout: 10_000 });

  // create a matchday squad
  await page.goto("/matchday");
  await page.getByTestId("fixture-opponent").fill("E2E United");
  await page.getByTestId("fixture-kickoff").fill("2030-05-04T15:00");
  await page.getByTestId("create-fixture").click();
  await page.waitForURL(/\/matchday\/[^/]+$/);
  await page.getByTestId("auto-pick").click();
  await page.getByTestId("save-matchday").click();
  await expect(page.getByText(/saved/i).first()).toBeVisible();
});
