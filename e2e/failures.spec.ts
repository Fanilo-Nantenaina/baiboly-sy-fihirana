import { expect, test } from "@playwright/test";

/** Un navigateur plein : le moteur démarre d’un `Blob`, où l’on glisse une base qui refuse d’écrire. */
function fillTheDisk() {
  const refuse =
    'if (self.IDBObjectStore) IDBObjectStore.prototype.put = () => { throw new DOMException("plein", "QuotaExceededError"); };\n';
  const Whole = Blob;
  globalThis.Blob = class extends Whole {
    constructor(parts: BlobPart[] = [], options: BlobPropertyBag = {}) {
      super(options.type === "text/javascript" ? [refuse, ...parts] : parts, options);
    }
  };
}

test("says that a favourite was not saved, and keeps a trace", async ({ page }) => {
  await page.addInitScript(fillTheDisk);
  await page.goto("");
  await expect(page.locator(".splash")).toHaveCount(0);
  await page.getByRole("dialog").getByRole("button", { name: "Akatona" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const search = page.getByRole("searchbox").first();
  await search.fill("5");
  await search.press("Enter");
  const heart = page.getByRole("button", { name: "Ankafiziko", exact: true });
  await heart.click();
  await expect(page.locator(".toast")).toContainText("Tsy voatahiry izay vao novaina");
  await expect(heart).toHaveAttribute("aria-pressed", "false");

  await page.getByRole("button", { name: "Rehetra", exact: true }).click();
  await page.getByRole("button", { name: "Momba ny app" }).click();
  await page.getByText("Hijery ny voarakitra").click();
  await expect(page.locator(".journal")).toContainText("QuotaExceededError");
});
