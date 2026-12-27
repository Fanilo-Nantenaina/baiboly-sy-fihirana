import { expect, test } from "@playwright/test";

test("tells what is new after an update, only once", async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.length === 0)
      localStorage.setItem("baiboly.start", JSON.stringify({ version: "0.6.0", church: true }));
  });
  await page.goto("");
  await expect(page.locator(".splash")).toHaveCount(0);
  const panel = page.getByRole("dialog");
  await expect(panel).toContainText("Kinova 0.7.0");
  await expect(panel).not.toContainText("Kinova 0.6.0");
  await panel.getByRole("button", { name: "Hanohy" }).click();
  await expect(panel).toHaveCount(0);
  await page.reload();
  await expect(page.locator(".splash")).toHaveCount(0);
  await page.waitForTimeout(500);
  await expect(panel).toHaveCount(0);
});
