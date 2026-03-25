import { defineConfig, devices } from "@playwright/test";
import path from "path";

export default defineConfig({
  testDir: "./tests",
  timeout: 3 * 60 * 1000,
  fullyParallel: false, // Set to false for persistent sessions
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1, // Crucial: Only 1 worker can use the same userDataDir at a time
  reporter: "html",

  use: {
    headless: false,
    trace: "on-first-retry",
    // This folder will store your WhatsApp/Telegram login data
    launchOptions: {
      args: ["--no-sandbox"],
    },
  },

  projects: [
    {
      name: "chromium",

      use: {
        ...devices["Desktop Chrome"],
      },
    },
  ],
});
