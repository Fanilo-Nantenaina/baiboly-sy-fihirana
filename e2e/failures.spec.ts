import { expect, test } from "@playwright/test";
import { ask, heart, settle } from "./steps";

/** À la première visite, le moteur démarre d’un `Blob` : on y glisse de quoi le faire tomber. */
function slipIntoTheEngine(code: string) {
  const Whole = Blob;
  globalThis.Blob = class extends Whole {
    constructor(parts: BlobPart[] = [], options: BlobPropertyBag = {}) {
      super(options.type === "text/javascript" ? [code, ...parts] : parts, options);
    }
  };
}

const FULL_DISK =
  'if (self.IDBObjectStore) IDBObjectStore.prototype.put = () => { throw new DOMException("plein", "QuotaExceededError"); };\n';

/** Le premier favori fait tomber le moteur, qui ne répond plus ensuite. */
const FRAGILE_ENGINE = `{
  const start = WebAssembly.instantiate;
  let broken = false;
  WebAssembly.instantiate = async (...given) => {
    const { exports } = await start(...given);
    let dead = false;
    const ask = (from, length) => {
      const asked = new TextDecoder().decode(new Uint8Array(exports.memory.buffer, from, length));
      if (!broken && asked.includes("set_favorite")) broken = dead = true;
      if (dead) throw new WebAssembly.RuntimeError("unreachable");
      return exports.ask(from, length);
    };
    return { exports: { ...exports, ask } };
  };
}
`;

test("says that a favourite was not saved, and keeps a trace", async ({ page }) => {
  await page.addInitScript(slipIntoTheEngine, FULL_DISK);
  await page.goto("");
  await expect(page.locator(".splash")).toHaveCount(0);
  await page.getByRole("dialog").getByRole("button", { name: "Akatona" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const search = page.getByRole("searchbox").first();
  await search.fill("5");
  await search.press("Enter");
  await heart(page).click();
  await expect(page.locator(".toast")).toContainText("Tsy voatahiry izay vao novaina");
  await expect(heart(page)).toHaveAttribute("aria-pressed", "false");

  await page.getByRole("button", { name: "Rehetra", exact: true }).click();
  await page.getByRole("button", { name: "Momba ny app" }).click();
  await page.getByText("Hijery ny voarakitra").click();
  await expect(page.locator(".journal")).toContainText("QuotaExceededError");
});

test("starts the engine again after it fell", async ({ page }) => {
  await page.addInitScript(slipIntoTheEngine, FRAGILE_ENGINE);
  await page.goto("");
  await settle(page, "FJKM");
  await ask(page, "5");
  await heart(page).click();
  await expect(page.locator(".toast")).toBeVisible();
  await expect(heart(page)).toHaveAttribute("aria-pressed", "false");
  await heart(page).click();
  await expect(heart(page)).toHaveAttribute("aria-pressed", "true");
});

test("reaches nothing but its own site", async ({ page }) => {
  await page.goto("");
  const refused = await page.evaluate(
    () =>
      new Promise<string>((resolve) => {
        addEventListener("securitypolicyviolation", (event) => resolve(event.effectiveDirective));
        fetch("https://github.com/a", { mode: "no-cors" }).catch(() => {});
      }),
  );
  expect(refused).toBe("connect-src");
});
