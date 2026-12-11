import { defineConfig, devices } from "@playwright/test";

// The gallery is served under /nicoscript-ui/, as on GitHub Pages, so relative links are tested for real.
const port = 4173;
export default defineConfig({
  testDir: "e2e",
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: `http://localhost:${port}/nicoscript-ui/` },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
  webServer: { command: `node scripts/serve.mjs ${port}`, url: `http://localhost:${port}/nicoscript-ui/`, reuseExistingServer: !process.env.CI },
});
