import type { Page } from "@playwright/test";
import { dock, expect, test } from "./steps";

const PAGE = "fampidinana/";
const FILE =
  "https://github.com/Fanilo-Nantenaina/baiboly-sy-fihirana/releases/download/v9.8.7/app.apk";

const RELEASE = {
  tag_name: "v9.8.7",
  assets: [{ name: "app.apk", state: "uploaded", browser_download_url: FILE }],
};

const answer = (page: Page, json: object) =>
  page.route("https://api.github.com/**", (route) =>
    route.fulfill({ headers: { "access-control-allow-origin": "*" }, json }),
  );

/** Safari ne laisse pas remplacer une réponse une fois le site gardé sur le téléphone : la page la reçoit d’elle-même. */
const answerInPage = (page: Page, json: object) =>
  page.addInitScript((text) => {
    const ask = window.fetch.bind(window);
    window.fetch = (input, init) =>
      String(input).startsWith("https://api.github.com/")
        ? Promise.resolve(new Response(text))
        : ask(input, init);
  }, JSON.stringify(json));

test("leads each phone to its own app", async ({ page }, { project }) => {
  await answer(page, RELEASE);
  await page.goto(PAGE);
  const android = project.name.startsWith("android");
  await expect(page.locator("#android small")).toHaveText("v9.8.7");
  await expect(page.locator("#android a").first()).toHaveAttribute("href", FILE);
  const go = page.getByRole("link", {
    name: android ? "Hampidina ho an’ny Android" : "Hanokatra ny app",
  });
  await expect(go).toHaveAttribute("href", android ? FILE : /\/baiboly-sy-fihirana\/$/);
  await expect(page.locator(".card").first()).toHaveId(android ? "android" : "apple");
});

test.describe("on a computer", () => {
  test.use({
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140.0.0.0 Safari/537.36",
    viewport: { width: 1280, height: 800 },
    isMobile: false,
    hasTouch: false,
  });

  test("opens the app at once", async ({ page }) => {
    await answer(page, RELEASE);
    await page.goto(PAGE);
    await expect(page.locator(".card").first()).toHaveId("computer");
    await expect(page.locator(".hero__go")).toHaveAttribute("href", /\/baiboly-sy-fihirana\/$/);
    await expect(page.locator(".hero__go")).toHaveText("Hanokatra ny app");
  });
});

test("still leads to the app when GitHub names no release", async ({ page }) => {
  await answer(page, {});
  await page.goto(`${PAGE}fr/`);
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await expect(page.locator("#android a").first()).toHaveAttribute("href", /\/releases\/latest$/);
  await page.getByRole("link", { name: "English" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Download Baiboly sy Fihirana");
});

test("stays itself once the app is kept on the phone", async ({ page }) => {
  await answerInPage(page, RELEASE);
  await page.goto("");
  await expect(dock(page)).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await page.goto(PAGE);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Hampidina ny Baiboly sy Fihirana",
  );
  await expect(page.locator("#android small")).toHaveText("v9.8.7");
  await page.locator("#apple a").click();
  await expect(dock(page)).toBeVisible();
});
