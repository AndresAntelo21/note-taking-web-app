import { defineConfig } from "@playwright/test";
const baseURL = "http://127.0.0.1:4398";
export default defineConfig({
  testDir: "tests",
  workers: 1,
  timeout: 22000,
  expect: { timeout: 4000 },
  use: {
    baseURL,
    channel: process.platform === "win32" ? "msedge" : undefined,
    viewport: { width: 1440, height: 900 },
    actionTimeout: 4000,
  },
  webServer: {
    command: "npm run preview -- --host 127.0.0.1 --port 4398",
    url: baseURL,
    timeout: 15000,
  },
});
