import type { Page } from "@playwright/test";
import { ask, dock, expect, settle, test } from "./steps";

/** Rejoués aussi avec les animations, que les autres parcours coupent. */
const ANIMATED = { tag: "@animated" };

const back = (page: Page) => page.evaluate(() => history.back());
const heading = (page: Page, name: string | RegExp) =>
  page.getByRole("heading", { level: 1, name });
const bar = (page: Page) => page.locator(".selection-bar");

/** Un verset choisi, dans le passage que l’on vient de chercher. */
async function selectVerse(page: Page) {
  await settle(page, "FLM");
  await ask(page, "Jao 3:16");
  await page.getByRole("button", { name: /^Andininy 16/ }).click();
  await expect(bar(page)).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.goto("");
  await expect(page.locator(".splash")).toHaveCount(0);
});

test("goes back one step at a time", ANIMATED, async ({ page }) => {
  await selectVerse(page);
  await back(page);
  await expect(bar(page)).toBeHidden();
  await expect(heading(page, "Jaona 3:16")).toBeVisible();

  await page.getByRole("button", { name: /^Andininy 16/ }).click();
  await page.getByRole("button", { name: "Marika sy naoty" }).click();
  const sheet = page.getByRole("dialog", { name: "Marika sy naoty" });
  await expect(sheet).toBeVisible();
  await back(page);
  await expect(sheet).toHaveCount(0);
  await expect(heading(page, "Jaona 3:16")).toBeVisible();

  await back(page);
  await expect(page.getByRole("searchbox").first()).toBeVisible();
});

test("keeps a verse touched as soon as it shows", async ({ page }) => {
  await settle(page, "FLM");
  await page.evaluate(() => {
    const touch = new MutationObserver(() => {
      const verse = document.querySelector<HTMLElement>(".verse");
      if (!verse) return;
      touch.disconnect();
      verse.click();
    });
    touch.observe(document, { subtree: true, childList: true });
  });
  await ask(page, "Jao 3:16");
  await expect(heading(page, "Jaona 3:16")).toBeVisible();
  await page.waitForTimeout(500);
  await expect(bar(page)).toBeVisible();
});

test("leaves a selection behind when going elsewhere", ANIMATED, async ({ page }) => {
  await selectVerse(page);
  await dock(page)
    .getByRole("button", { name: "Fihirana" })
    .evaluate((tab: HTMLElement) => tab.click());
  await expect(heading(page, "Jaona 3:16")).toBeHidden();
  await back(page);
  await expect(heading(page, "Jaona 3:16")).toBeVisible();
  await expect(bar(page)).toBeHidden();
});

test("starts again from home when what it kept cannot be read", async ({ page }) => {
  await settle(page, "FLM");
  await page.evaluate(() => {
    localStorage.setItem("baiboly.session", JSON.stringify({ tab: "radio", at: 0, places: 5 }));
    localStorage.setItem("baiboly.scroll", JSON.stringify({ ask: 120 }));
    localStorage.setItem("baiboly.worship", JSON.stringify([1]));
  });
  await page.reload();
  await expect(page.locator(".splash")).toHaveCount(0);
  await expect(page.getByRole("searchbox").first()).toBeVisible();
  await expect(page.locator(".failure")).toHaveCount(0);
});
