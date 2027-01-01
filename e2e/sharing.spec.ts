import type { Page } from "@playwright/test";
import { dock, expect, settle, test } from "./steps";

const OPAQUE = 255;

/** Ce que l’on voit au milieu de l’image, quel que soit le dessin. */
const painted = (page: Page) =>
  page.locator("canvas").evaluate((canvas: HTMLCanvasElement) => {
    const { width, height } = canvas;
    return canvas.getContext("2d")!.getImageData(width / 2, height / 2, 1, 1).data[3];
  });

async function shareVerseOfDay(page: Page) {
  await page.goto("");
  await expect(dock(page)).toBeVisible();
  await expect(page.locator(".splash")).toHaveCount(0);
  await settle(page, "FLM");
  await page.getByRole("button", { name: "Zaraina", exact: true }).first().click();
  for (const style of ["Miloko", "Mazava", "Maizina"]) {
    await page.getByRole("dialog").getByText(style, { exact: true }).click();
    await expect.poll(() => painted(page)).toBe(OPAQUE);
  }
}

test("shows the picture of a verse before it is sent", async ({ page }) => {
  await shareVerseOfDay(page);
  const refused = await page.evaluate(async () => {
    const faces = [...document.fonts];
    const answers = await Promise.allSettled(faces.map((face) => face.load()));
    return faces.filter((_, i) => answers[i].status === "rejected").map(({ family }) => family);
  });
  expect(refused).toEqual([]);
});

test("draws that picture even when its fonts are out of reach", async ({ page }) => {
  await page.addInitScript(() => {
    FontFaceSet.prototype.load = () => Promise.reject(new Error("out of reach"));
  });
  await shareVerseOfDay(page);
});
