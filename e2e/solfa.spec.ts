import type { Page } from "@playwright/test";
import { expect, openService, settle, test } from "./steps";

/** La mesure qui se chante, comptée depuis le début de l’air. */
const barNow = (page: Page) =>
  page
    .locator(".solfa:has([data-playing=true])")
    .evaluate((view) =>
      [...view.querySelectorAll(".solfa-bar")].findIndex((bar) =>
        bar.querySelector(".solfa-bar__now"),
      ),
    );

test.beforeEach(async ({ page }) => {
  await page.goto("");
  await expect(page.locator(".splash")).toHaveCount(0);
});

test("keeps its place in the tune when another voice is brought forward", async ({ page }) => {
  const isMute = await page.evaluate(() => !("AudioContext" in window));
  test.skip(isMute, "le WebKit de Windows n’a pas de son");
  await settle(page, "FLM");
  const service = await openService(page);
  const tune = service
    .locator(".solfa")
    .filter({ has: page.locator("[aria-label=Tenor]") })
    .first();
  await tune.getByRole("button", { name: "Alefa ny feony" }).click();
  await expect.poll(() => barNow(page)).toBeGreaterThan(0);
  const [now, card] = await tune.evaluate((view) =>
    [view.querySelector(".solfa-bar__now"), view.closest(".step")].map(
      (it) => it && getComputedStyle(it).backgroundColor,
    ),
  );
  expect(now).not.toBe(card);
  await tune.getByRole("button", { name: "Tenor", exact: true }).click();
  await expect(tune.getByRole("button", { name: "Tenor", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(await barNow(page)).toBeGreaterThan(0);
  await tune.getByRole("button", { name: "Atsahatra kely" }).click();
  await expect(tune.getByRole("button", { name: "Alefa ny feony" })).toBeVisible();
});
