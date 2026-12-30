import { defineConfig, devices } from "@playwright/test";

const ADDRESS = "http://localhost:4173/baiboly-sy-fihirana/";

/** Le site tel qu’il sera publié, construit par `pnpm web`, dans les deux moteurs des téléphones. */
export default defineConfig({
  testDir: "e2e",
  outputDir: "test-results",
  forbidOnly: Boolean(process.env.CI),
  timeout: 60_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: ADDRESS,
    locale: "mg",
    contextOptions: { reducedMotion: "reduce" },
    trace: "retain-on-failure",
  },
  projects: [
    { name: "android", use: devices["Pixel 7"] },
    { name: "iphone", use: devices["iPhone 14"] },
    {
      name: "android-animated",
      grep: /@animated/,
      use: { ...devices["Pixel 7"], contextOptions: { reducedMotion: "no-preference" } },
    },
  ],
  webServer: {
    command: "node scripts/web/serve.mjs",
    url: ADDRESS,
    reuseExistingServer: !process.env.CI,
  },
});
