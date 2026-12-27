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

const dock = (page: Page) => page.getByRole("navigation", { name: "Fizarana", exact: true });
const heart = (page: Page) => page.getByRole("button", { name: "Ankafiziko", exact: true });

async function ask(page: Page, query: string) {
  await dock(page).getByRole("button", { name: "Hitady" }).click();
  const search = page.getByRole("searchbox").first();
  await search.fill(query);
  await search.press("Enter");
}

test.beforeEach(async ({ page }) => {
  await page.goto("");
  await expect(dock(page)).toBeVisible();
  await expect(page.locator(".splash")).toHaveCount(0);
});

test("opens a passage from its reference", async ({ page }) => {
  await ask(page, "Jaona 3:16");
  await expect(page.getByRole("heading", { level: 1, name: "Jaona 3:16" })).toBeVisible();
  await expect(page.locator(".reader")).toContainText("Fa toy izao no nitiavan’Andriamanitra");
});

test("keeps a favourite after the page is closed", async ({ page }) => {
  await ask(page, "5");
  await expect(heart(page)).toHaveAttribute("aria-pressed", "false");
  await heart(page).click();
  await expect(heart(page)).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(dock(page)).toBeVisible();
  await ask(page, "5");
  await expect(heart(page)).toHaveAttribute("aria-pressed", "true");
});

test("marks the section being read, down to the last one", async ({ page }) => {
  await dock(page).getByRole("button", { name: "Litorjia" }).click();
  const strip = page.getByRole("navigation", { name: "Fizaran’ny litorjia" });
  const current = strip.locator("[aria-current]");
  await strip.getByRole("button", { name: "TORITENY" }).click();
  await expect(current).toContainText("TORITENY");
  await page
    .locator(".app__page:not([hidden]) .screen:not([hidden]) .screen__content")
    .evaluate((content) => content.scrollTo(0, content.scrollHeight));
  await expect(current).toContainText("VAVAKA FARANY");
  await expect(current).toBeInViewport();
});
