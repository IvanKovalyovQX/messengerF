import { test, chromium } from "@playwright/test";
import { App } from "../pages/app";
import { ExcelLogger } from "../utils/excel.logger";
import path from "path";

test("12-Hour Bridge with 3-Hour Restarts", async () => {
  const userDataDir = path.join(process.cwd(), ".browser-session");
  const logger = new ExcelLogger();
  const processedIds = new Set<string>();

  const TOTAL_DURATION = 12 * 60 * 60 * 1000;
  const RESTART_INTERVAL = 3 * 60 * 1000//3 * 60 * 60 * 1000;
  const startTime = Date.now();

  while (Date.now() - startTime < TOTAL_DURATION) {
    const context = await chromium.launchPersistentContext(userDataDir, {
      headless: false,
      args: ["--no-sandbox", "--disable-dev-shm-usage"],
    });

    const tgPage = context.pages()[0];
    const waPage = await context.newPage();
    const app = new App(tgPage, waPage);

    try {
      await Promise.all([
        app.telegram.waitForLogin(),
        app.whatsapp.waitForLogin(),
      ]);

      const remaining = TOTAL_DURATION - (Date.now() - startTime);
      const sessionLimit = Math.min(RESTART_INTERVAL, remaining);
      const sessionEnd = Date.now() + sessionLimit;

      while (Date.now() < sessionEnd) {
        const messages = await app.telegram.getNewMessages();

        for (const msg of messages) {
          if (processedIds.has(msg.id)) continue;

          const text = msg.text;
          const isAlpha = /\bAlpha\b/i.test(text);
          const isDaySun = /\b(Day|Sun)\b/i.test(text);
          const isStarEcho = /\b(Star|Echo)\b/i.test(text);

          if (isAlpha) {
            await app.whatsapp.sendMessage("Family", text);
            await app.whatsapp.sendMessage("Family 2", text);
            await logger.parseAndLogExcel(text);
          } else {
            if (isDaySun) await app.whatsapp.sendMessage("Family", text);
            if (isStarEcho) await app.whatsapp.sendMessage("Family 2", text);
          }
          processedIds.add(msg.id);
        }
        await tgPage.waitForTimeout(15000); // 15s poll
      }
    } catch (err) {
      console.error("Session Error:", err);
    } finally {
      await context.close();
    }
  }
});
