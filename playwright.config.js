import { defineConfig } from "@playwright/test";
import { mkdtempSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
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
    command: "node dist/server/entry.mjs",
    url: baseURL,
    env: {
      PORT: "4398",
      HOST: "127.0.0.1",
      NOTES_DATA_DIR: mkdtempSync(join(tmpdir(), "notes-test-")),
      BETTER_AUTH_URL: baseURL,
    },
    timeout: 15000,
  },
});
