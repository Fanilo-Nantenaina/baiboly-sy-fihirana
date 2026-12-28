import { expect, test as base, type Page } from "@playwright/test";

/** Chaque parcours échoue aussi sur une erreur que la page n’a pas montrée, règles de sécurité comprises. */
const test = base.extend<{ quiet: void }>({
  quiet: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(String(error)));
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
      });
      await use();
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});

const LATE_MS = 4_000;

const dock = (page: Page) => page.getByRole("navigation", { name: "Fizarana", exact: true });
const start = (page: Page) => page.getByRole("dialog");
const heart = (page: Page) => page.getByRole("button", { name: "Ankafiziko", exact: true });

async function ask(page: Page, query: string) {
  await dock(page).getByRole("button", { name: "Hitady" }).click();
  const search = page.getByRole("searchbox").first();
  await search.fill(query);
  await search.press("Enter");
}

/** Première visite : l’Église, puis le tour du propriétaire. */
async function settle(page: Page, church: string) {
  await expect(start(page)).toContainText("Iza amin’ireo ny fiangonanao");
  await start(page).getByRole("button", { name: church }).click();
  await start(page).getByRole("button", { name: "Hanomboka" }).click();
  await expect(start(page)).toHaveCount(0);
}

/** Le culte, une fois dit si la Sainte-Cène a lieu quand le livre le demande. */
async function openService(page: Page) {
  await dock(page).getByRole("button", { name: "Litorjia" }).click();
  const service = page.locator(".liturgy");
  const question = page.getByRole("group", { name: "Fanasan’ny Tompo" }).getByRole("button");
  await expect(question.first().or(service)).toBeVisible();
  if (await question.first().isVisible()) await question.first().click();
  await expect(service).toBeVisible();
  return service;
}

const menu = (page: Page, name: string) =>
  page.getByRole("dialog", { name: "Rehetra" }).getByRole("button", { name });

test.beforeEach(async ({ page }) => {
  await page.goto("");
  await expect(dock(page)).toBeVisible();
  await expect(page.locator(".splash")).toHaveCount(0);
});

test("asks a newcomer for a church, only once", async ({ page }) => {
  await settle(page, "FJKM");
  await dock(page).getByRole("button", { name: "Rehetra" }).click();
  await expect(menu(page, "Fandevenana")).toBeVisible();
  await expect(menu(page, "Fikirana")).toContainText("FJKM");
  await page.reload();
  await expect(page.locator(".splash")).toHaveCount(0);
  await expect(dock(page)).toBeVisible();
  await page.waitForTimeout(500);
  await expect(start(page)).toHaveCount(0);
});

test("lets a passer-by look without choosing", async ({ page }) => {
  await start(page).getByRole("button", { name: "Hijery fotsiny aloha" }).click();
  await start(page).getByRole("button", { name: "Pejy 1 amin’ny 2" }).click();
  await expect(start(page)).toContainText("Iza amin’ireo ny fiangonanao");
  await start(page).getByRole("button", { name: "Akatona" }).click();
  await expect(start(page)).toHaveCount(0);
});

test("speaks the language one chooses, and leaves the texts in theirs", async ({ page }) => {
  const root = page.locator("html");
  await expect(root).toHaveAttribute("lang", "mg");
  await start(page).getByRole("button", { name: "Français" }).click();
  await expect(root).toHaveAttribute("lang", "fr");
  await start(page).getByRole("button", { name: "FJKM" }).click();
  await start(page).getByRole("button", { name: "Commencer" }).click();
  await expect(start(page)).toHaveCount(0);

  await page.reload();
  await expect(page.locator(".splash")).toHaveCount(0);
  const sections = page.getByRole("navigation", { name: "Rubriques", exact: true });
  await sections.getByRole("button", { name: "Bible" }).click();
  await expect(page.getByRole("heading", { name: "Bible", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Genesisy", exact: true })).toBeVisible();

  await sections.getByRole("button", { name: "Plus" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Réglages" }).click();
  await page.getByRole("button", { name: "English" }).click();
  await expect(root).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { name: "Settings", exact: true })).toBeVisible();
});

test("opens a passage from its reference", async ({ page }) => {
  await settle(page, "FLM");
  await ask(page, "Jaona 3:16");
  await expect(page.getByRole("heading", { level: 1, name: "Jaona 3:16" })).toBeVisible();
  await expect(page.locator(".reader")).toContainText("Fa toy izao no nitiavan’Andriamanitra");
});

test("keeps a favourite after the page is closed", async ({ page }) => {
  await settle(page, "FLM");
  await ask(page, "5");
  await expect(heart(page)).toHaveAttribute("aria-pressed", "false");
  await heart(page).click();
  await expect(heart(page)).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(dock(page)).toBeVisible();
  await ask(page, "5");
  await expect(heart(page)).toHaveAttribute("aria-pressed", "true");
});

test("highlights a verse from the bar at the bottom", async ({ page }) => {
  await settle(page, "FLM");
  await ask(page, "Jao 3:16");
  const verse = page.getByRole("button", { name: /^Andininy 16/ });
  await verse.click();
  await page.getByRole("button", { name: "Marika sy naoty" }).click();
  const sheet = page.getByRole("dialog", { name: "Marika sy naoty" });
  await sheet.getByRole("button", { name: "Manga" }).click();
  await expect(sheet).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Andininy 16, marika manga" })).toBeVisible();
});

test("marks the section being read, down to the last one", async ({ page }) => {
  await settle(page, "FLM");
  await openService(page);
  const strip = page.getByRole("navigation", { name: "Fizaran’ny litorjia" });
  const current = strip.locator("[aria-current]");
  const middle = strip.getByRole("button").nth(1);
  await middle.click();
  await expect(middle).toHaveAttribute("aria-current");
  await page
    .locator(".app__page:not([hidden]) .screen:not([hidden]) .screen__content")
    .evaluate((content) => content.scrollTo(0, content.scrollHeight));
  await expect(strip.getByRole("button").last()).toHaveAttribute("aria-current");
  await expect(current).toBeInViewport();
});

test("always shows the sol-fa of what the FLM service sings", async ({ page }) => {
  await settle(page, "FLM");
  const service = await openService(page);
  const sung = service.locator(".step").filter({ hasText: "♪" });
  await expect(sung).not.toHaveCount(0);
  await expect(sung.filter({ hasNot: page.locator(".solfa-staff") })).toHaveCount(0);
  await sung.first().getByRole("button", { expanded: false }).click();
  const metronome = sung.first().getByRole("switch", { name: "Metronome" });
  await metronome.click();
  await expect(metronome).toBeChecked();
});

test("shows the service of the church one chose, even when its texts come late", async ({
  page,
  context,
}) => {
  await context.route(/fiangonana-fjkm/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, LATE_MS));
    await route.continue();
  });
  await settle(page, "FJKM");
  const service = await openService(page);
  await expect(service).toContainText("Mpitandrina");
  const shown = await service.innerText();
  await page.reload();
  await expect(page.locator(".splash")).toHaveCount(0);
  expect(await (await openService(page)).innerText()).toBe(shown);
});

test("may only reach GitHub to count a visit", async ({ page }) => {
  await page.route(/github/, (route) => route.fulfill({ body: "1" }));
  const reaches = (address: string) =>
    page.evaluate(
      (it) =>
        fetch(it, { mode: "no-cors" }).then(
          () => true,
          () => false,
        ),
      address,
    );
  expect(await reaches("https://github.com/a")).toBe(true);
  expect(await reaches("https://release-assets.githubusercontent.com/a")).toBe(true);
  await expect(page.locator('meta[http-equiv="Content-Security-Policy"]')).toHaveAttribute(
    "content",
    /connect-src 'self' https:\/\/github\.com https:\/\/\*\.githubusercontent\.com;/,
  );
});

test("starts with the smallest text on a phone, and leaves a computer as it was", async ({
  page,
  browser,
}) => {
  const textSize = (it: Page) =>
    it.evaluate(() => getComputedStyle(document.documentElement).fontSize);
  expect(parseFloat(await textSize(page))).toBeCloseTo(14.4);
  const size = { width: 1440, height: 900 };
  const computer = await browser.newContext({
    viewport: size,
    screen: size,
    isMobile: false,
    hasTouch: false,
  });
  const wide = await computer.newPage();
  await wide.goto("");
  await expect(wide.getByRole("dialog")).toBeVisible();
  expect(await textSize(wide)).toBe("18px");
  await computer.close();
});
