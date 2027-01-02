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

test("moves the marker forward only, even when the clock of the sound wavers", async ({ page }) => {
  const isMute = await page.evaluate(() => !("AudioContext" in window));
  test.skip(isMute, "le WebKit de Windows n’a pas de son");
  /* Un téléphone ne met l’heure de son son à jour que de temps en temps, avec une erreur à chaque fois. */
  await page.evaluate(() => {
    const own = AudioContext.prototype.getOutputTimestamp;
    AudioContext.prototype.getOutputTimestamp = function () {
      const { contextTime = 0, performanceTime } = own.call(this);
      const error = Math.floor(performance.now() / 50) % 2 ? 0.06 : -0.06;
      return { contextTime: contextTime + error, performanceTime };
    };
  });
  await settle(page, "FLM");
  const service = await openService(page);
  const tune = service
    .locator(".solfa")
    .filter({ has: page.locator("[aria-label=Tenor]") })
    .first();
  await tune.getByRole("button", { name: "Alefa ny feony" }).click();
  await expect.poll(() => barNow(page)).toBeGreaterThanOrEqual(0);
  const places = await tune.evaluate(async (view) => {
    const seen: number[] = [];
    const until = performance.now() + 5000;
    while (performance.now() < until) {
      const marks = [...view.querySelectorAll(".solfa-bar__now, .solfa-bar__pulse")];
      const place = marks.findIndex((it) => it.matches(".solfa-bar__now"));
      const column = parseInt(getComputedStyle(marks[place] ?? view).gridColumnStart) || 0;
      if (place >= 0 && seen.at(-1) !== place * 100 + column) seen.push(place * 100 + column);
      await new Promise(requestAnimationFrame);
    }
    return seen;
  });
  expect(places.length).toBeGreaterThan(3);
  expect(places).toEqual([...places].sort((one, other) => one - other));
});
