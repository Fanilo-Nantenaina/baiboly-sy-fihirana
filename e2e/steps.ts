import { expect, test as base, type Page } from "@playwright/test";

export { expect };

/** Chaque parcours échoue aussi sur une erreur que la page n’a pas montrée, règles de sécurité comprises. */
export const test = base.extend<{ quiet: void }>({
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

export const dock = (page: Page) => page.getByRole("navigation", { name: "Fizarana", exact: true });
export const heart = (page: Page) => page.getByRole("button", { name: "Ankafiziko", exact: true });
export const start = (page: Page) => page.getByRole("dialog");

export async function ask(page: Page, query: string) {
  await dock(page).getByRole("button", { name: "Hitady" }).click();
  const search = page.getByRole("searchbox").first();
  await search.fill(query);
  await search.press("Enter");
}

/** Première visite : l’Église, puis le tour du propriétaire. */
export async function settle(page: Page, church: string) {
  await expect(start(page)).toContainText("Iza amin’ireo ny fiangonanao");
  await start(page).getByRole("button", { name: church }).click();
  await start(page).getByRole("button", { name: "Hanomboka" }).click();
  await expect(start(page)).toHaveCount(0);
}
