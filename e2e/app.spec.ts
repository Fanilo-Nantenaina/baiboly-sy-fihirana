import type { Page } from "@playwright/test";
import { ask, dock, expect, heart, openService, settle, start, test } from "./steps";

const LATE_MS = 4_000;

const menu = (page: Page, name: string) =>
  page.getByRole("dialog", { name: "Rehetra" }).getByRole("button", { name });

test.beforeEach(async ({ page }) => {
  await page.goto("");
  await expect(dock(page)).toBeVisible();
  await expect(page.locator(".splash")).toHaveCount(0);
});

test("asks a newcomer for a church, only once", async ({ page }) => {
  await settle(page, "FJKM");
  // Une page rechargée couperait la demande en cours, ce que Safari dit comme une panne.
  await expect(page.getByRole("region", { name: "Mofon’aina" })).toContainText("Mofon’aina anio");
  await dock(page).getByRole("button", { name: "Rehetra" }).click();
  await expect(menu(page, "Fikirana")).toContainText("FJKM");
  await expect(menu(page, "Sakramenta sy fombam-piangonana")).toHaveCount(0);
  await page.reload();
  await expect(page.locator(".splash")).toHaveCount(0);
  await expect(dock(page)).toBeVisible();
  await page.waitForTimeout(500);
  await expect(start(page)).toHaveCount(0);
});

test("shows the devotion of the day to the church that publishes one, and keeps it", async ({
  page,
  context,
}) => {
  await settle(page, "FJKM");
  const card = page.getByRole("region", { name: "Mofon’aina" });
  await expect(card).toContainText("Mofon’aina anio");
  await expect(card).toContainText("Sambatra izay mpianatr’i Jesoa\u202f!");
  const link = card.getByRole("link", { name: "Vakina ao amin’ny fjkm.mg" });
  await expect(link).toHaveAttribute(
    "href",
    "https://www.fjkm.mg/fampianarana/mofonaina/sambatra/",
  );
  await context.unroute("https://www.fjkm.mg/**");
  await context.route("https://www.fjkm.mg/**", () => {
    throw new Error("asked again on the same day");
  });
  await page.reload();
  await expect(card).toContainText("Mofon’aina anio");
});

test("finds a ceremony under the title of its book, and comes back to it", async ({ page }) => {
  await settle(page, "FLM");
  await dock(page).getByRole("button", { name: "Rehetra" }).click();
  await menu(page, "Sakramenta sy fombam-piangonana").click();
  const group = page.getByRole("button", { name: "Fanambadiana", exact: true });
  await group.click();
  await page.getByRole("button", { name: "Tsodranom-panambadiana" }).click();
  await expect(page.locator(".liturgy")).toBeVisible();
  await page.goBack();
  await expect(group).toHaveAttribute("aria-pressed", "true");
});

test("keeps the hymn chosen for a ceremony at its place", async ({ page }) => {
  await settle(page, "FLM");
  await dock(page).getByRole("button", { name: "Rehetra" }).click();
  await menu(page, "Sakramenta sy fombam-piangonana").click();
  await page.getByRole("button", { name: "Fanambadiana", exact: true }).click();
  await page.getByRole("button", { name: "Tsodranom-panambadiana" }).click();
  const ceremony = page.locator(".liturgy");
  await ceremony.getByRole("button", { name: "Laharana" }).first().click();
  const pad = page.getByRole("dialog");
  await pad.getByRole("button", { name: "5", exact: true }).click();
  await pad.getByRole("button", { name: "Apetraka" }).click();
  await expect(ceremony.locator(".hymn-slot")).toHaveCount(1);
  await page.reload();
  await expect(ceremony.locator(".hymn-slot")).toHaveCount(1);
});

test("gives the colour and the prayer of the day", async ({ page }) => {
  await settle(page, "FLM");
  await dock(page).getByRole("button", { name: "Alahady" }).click();
  const day = page.locator(".sunday");
  await expect(day.locator(".colour-mark")).toBeVisible();
  await expect(day.getByText("Vavaka voatendry")).toBeVisible();
});

test("lets a passer-by look without choosing", async ({ page }) => {
  await start(page).getByRole("button", { name: "Hijery fotsiny aloha" }).click();
  await start(page).getByRole("button", { name: "Pejy 1 amin’ny 2" }).click();
  await expect(start(page)).toContainText("Iza amin’ireo ny fiangonanao");
  for (const content of await start(page).locator(".church__content").allTextContents())
    expect(content.length).toBeLessThan(200);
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

test("says the name of Jesus as the chosen church does, and the FFPM as printed", async ({
  page,
}) => {
  const saying = (name: string) => page.locator(".verse").filter({ hasText: name });
  await settle(page, "FLM");
  await ask(page, "Jaona 1");
  await expect(saying("Jesosy").first()).toBeVisible();

  await dock(page).getByRole("button", { name: "Rehetra" }).click();
  await menu(page, "Fikirana").click();
  await page.getByRole("button", { name: "FJKM" }).click();
  await expect(page.getByRole("main").getByText("Fiangonan’i Jesoa Kristy")).toBeVisible();
  await ask(page, "Jaona 1");
  await expect(saying("Jesoa").first()).toBeVisible();
  await expect(saying("Jesosy")).toHaveCount(0);

  await dock(page).getByRole("button", { name: "Fihirana" }).click();
  await page.getByRole("button", { name: "Lisitra feno" }).first().click();
  await page.getByRole("searchbox").fill("jesosy");
  const rows = page.locator(".hymn-index .list-row");
  await expect(rows.first()).toContainText("Jesosy");
});

test("lists verses in the order of the Bible, further down, and comes back to the same one", async ({
  page,
}) => {
  await settle(page, "FLM");
  await ask(page, "andriamanitra");
  const results = page.locator(".results");
  await results.getByRole("group").getByRole("button", { name: "Baiboly" }).click();
  await expect(results.locator("h4").first()).toHaveText("Genesisy");
  const rows = results.locator(".list-row");
  await expect(rows).toHaveCount(100);
  // Le premier geste : la page cesse alors de chercher sa place.
  await results.locator("h4").first().click();
  await rows.last().scrollIntoViewIfNeeded();
  await expect(rows.nth(150)).toBeAttached();
  const verse = rows.nth(150);
  const title = (await verse.locator(".list-row__title").textContent()) ?? "";
  await verse.scrollIntoViewIfNeeded();
  await expect(verse).toBeInViewport();
  await verse.click();
  await expect(results).toHaveCount(0);
  await page.goBack();
  const same = rows.filter({ has: page.getByText(title, { exact: true }) });
  await expect(same).toBeInViewport();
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

test("keeps the page under the clock of the phone when its bars shrink", async ({ page }) => {
  await settle(page, "FLM");
  await ask(page, "5");
  await expect(heart(page)).toBeVisible();
  const slid = await page.evaluate(() => {
    const root = document.documentElement;
    root.style.setProperty("--safe-bottom", "48px");
    root.dataset.chrome = "small";
    root.scrollTop = root.scrollHeight;
    return root.scrollTop;
  });
  expect(slid).toBe(0);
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

for (const church of ["FLM", "FJKM"])
  test(`sings any hymn by its number during the ${church} service`, async ({ page }) => {
    await settle(page, church);
    const service = await openService(page);
    await service.getByRole("button", { name: "Laharana", exact: true }).last().click();
    const pad = page.getByRole("dialog");
    for (const digit of ["3", "5", "7"])
      await pad.getByRole("button", { name: digit, exact: true }).click();
    await pad.locator(".hymn-pad__display").click();
    await expect(pad).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1, name: "357" })).toBeVisible();
  });

test("names the author of each hymn in the whole list, and finds his hymns", async ({ page }) => {
  await settle(page, "FLM");
  await dock(page).getByRole("button", { name: "Fihirana" }).click();
  await page.getByRole("button", { name: "Lisitra feno" }).first().click();
  const rows = page.locator(".hymn-index .list-row");
  await expect(rows.filter({ has: page.getByText("68", { exact: true }) })).toContainText(
    "W.E. Cousins",
  );
  const whole = await rows.count();
  await page.getByRole("searchbox").fill("cousins");
  await expect(rows.first()).toContainText("Cousins");
  expect(await rows.count()).toBeLessThan(whole);
  await expect(rows.filter({ hasNotText: "Cousins" })).toHaveCount(0);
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
