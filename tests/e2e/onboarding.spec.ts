import { expect, test } from "@playwright/test";

test("club admin can register and add the first player", async ({ page }) => {
  const stamp = Date.now();
  const clubName = `E2E City ${stamp}`;
  const email = `owner+${stamp}@example.com`;

  await page.goto("/register");
  await page.getByLabel("Your name").fill("Taylor Rivers");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel(/^Password$/).fill("touchline123");
  await page.getByLabel("Confirm password").fill("touchline123");
  await page.getByLabel("Club name").fill(clubName);
  await page.getByLabel("First team name").fill("Women Firsts");
  await page.getByRole("button", { name: "Create account" }).click();

  await page.waitForURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { name: /week overview/i })).toBeVisible();

  await page.goto("/squad");
  await page.getByLabel("First name").fill("Mia");
  await page.getByLabel("Last name").fill("Santos");
  await page.getByLabel("Squad number").fill("8");
  await page.getByLabel("Position").selectOption("CM");
  await page.getByLabel("Dominant foot").selectOption("RIGHT");
  await page.getByLabel("Email").last().fill("mia.santos@example.com");
  await page.getByRole("button", { name: "Add player" }).click();

  await expect(page.getByTestId("player-row-Santos")).toBeVisible();
  await expect(page.getByTestId("status-Santos")).toContainText(/available/i);
});
