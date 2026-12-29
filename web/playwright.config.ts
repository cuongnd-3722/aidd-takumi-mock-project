import { defineConfig, devices } from "@playwright/test";
import { getE2eAuthSecret } from "./e2e/support/e2e-env";

const PORT = 3100;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    viewport: { width: 1440, height: 900 },
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } }],
  webServer: {
    command: `npm run dev -- --port ${PORT}`,
    url: `http://localhost:${PORT}/login`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      AUTH_SECRET: getE2eAuthSecret(),
      AUTH_TRUST_HOST: "true",
      AUTH_URL: `http://localhost:${PORT}`,
      AUTH_GOOGLE_ID: "e2e-placeholder-client-id",
      AUTH_GOOGLE_SECRET: "e2e-placeholder-client-secret",
      NEXT_PUBLIC_EVENT_START_AT: "2025-12-26T18:30:00+07:00",
    },
  },
});
