import { expect, test, type Page } from "@playwright/test";
import { ask, heart, settle } from "./steps";

/** Lit ou remplace ce que la page garde, comme le ferait une autre version de l’app. */
const kept = (page: Page, json?: string) =>
  page.evaluate(
    (replacement) =>
      new Promise<{ json: string }>((resolve, reject) => {
        const opening = indexedDB.open("baiboly", 1);
        opening.onupgradeneeded = () => opening.result.createObjectStore("voatahiry");
        opening.onerror = () => reject(opening.error);
        opening.onsuccess = () => {
          const database = opening.result;
          const store = database.transaction("voatahiry", "readwrite").objectStore("voatahiry");
          if (replacement !== undefined) store.put({ json: replacement, revision: "hafa" }, "kept");
          const reading = store.get("kept");
          reading.onsuccess = () => {
            database.close();
            resolve(reading.result as { json: string });
          };
        };
      }),
    json,
  );

const opened = async (page: Page) => {
  await page.goto("");
  await expect(page.locator(".splash")).toHaveCount(0);
};

test("keeps what two tabs add at the same time", async ({ page, context }) => {
  await opened(page);
  await settle(page, "FLM");
  const other = await context.newPage();
  await opened(other);
  await ask(page, "5");
  await ask(other, "6");
  await Promise.all([heart(page).click(), heart(other).click()]);
  await expect(heart(page)).toHaveAttribute("aria-pressed", "true");
  await expect(heart(other)).toHaveAttribute("aria-pressed", "true");
  const { favorites } = JSON.parse((await kept(page)).json) as { favorites: { query: string }[] };
  expect(favorites.map(({ query }) => query).sort()).toEqual(["ffpm 5", "ffpm 6"]);
});

test("never writes over what a later version kept", async ({ page }) => {
  await opened(page);
  await settle(page, "FLM");
  const later = JSON.stringify({ version: 99, favorites: { new: "shape" } });
  await kept(page, later);
  await ask(page, "5");
  await heart(page).click();
  await expect(page.locator(".toast")).toBeVisible();
  /* La page cherche alors sa nouvelle version, et peut se recharger sous nos yeux. */
  await expect(async () => expect((await kept(page)).json).toBe(later)).toPass();
});

test("opens without data that cannot be read, and says so", async ({ page }) => {
  await opened(page);
  await settle(page, "FLM");
  await kept(page, "{coupé");
  await page.reload();
  await expect(page.locator(".toast")).toContainText("Simba ny rakitra");
  await ask(page, "5");
  await heart(page).click();
  await expect(heart(page)).toHaveAttribute("aria-pressed", "true");
});

test("takes over the texts an earlier version had stored under other names", async ({ page }) => {
  const stored = () =>
    page.evaluate(async () => {
      const texts = await (await caches.open("baiboly-soratra")).keys();
      return { names: (await caches.keys()).sort(), count: texts.length };
    });
  await opened(page);
  await settle(page, "FLM");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(async () => (await stored()).count).toBeGreaterThan(3);
  const count = await page.evaluate(async () => {
    const cache = await caches.open("baiboly-soratra");
    const former = await caches.open("soratra");
    const texts = (await cache.keys()).slice(0, 3);
    for (const text of texts) await former.put(text, (await cache.match(text))!);
    await caches.delete("baiboly-soratra");
    await (await caches.open("app")).put("https://hafa.example/", new Response("hafa"));
    /* Une autre adresse suffit pour qu’un service s’installe comme après une publication. */
    await navigator.serviceWorker.register("sw.js?hafa");
    return texts.length;
  });
  await expect.poll(stored).toEqual({ names: ["app", "baiboly-app", "baiboly-soratra"], count });
});
