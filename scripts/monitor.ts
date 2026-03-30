import { dataSet } from "./../utils/triggers";
import { chromium } from "@playwright/test";
import { App } from "../pages/app";
import { ExcelLogger } from "../utils/excel.logger";
import path from "path";
import { escapeRegExp } from "../utils/escapeRegExp";

async function startBridge() {
  const userDataDir = path.join(process.cwd(), ".browser-session");
  const logger = new ExcelLogger();
  const processedIds = new Set<string>();
  let isFirstScan = true; // Prevents sending chat history on startup

  const TOTAL_DURATION = 12 * 60 * 60 * 1000;
  const RESTART_INTERVAL = 3 * 60 * 60 * 1000; //3 * 60 * 60 * 1000;
  const startTime = Date.now();

  console.log("🚀 Starting Standalone Monitor (12 Hours)...");

  while (Date.now() - startTime < TOTAL_DURATION) {
    console.log(
      `\n--- Browser Restart at ${new Date().toLocaleTimeString()} ---`,
    );

    const context = await chromium.launchPersistentContext(userDataDir, {
      headless: false,
      args: ["--no-sandbox", "--disable-dev-shm-usage"],
    });

    try {
      const tgPage = context.pages()[0];
      const waPage = await context.newPage();
      const app = new App(tgPage, waPage);

      await app.telegram.waitForLogin();
      await app.whatsapp.waitForLogin();

      const sessionLimit = Math.min(
        RESTART_INTERVAL,
        TOTAL_DURATION - (Date.now() - startTime),
      );
      const sessionEnd = Date.now() + sessionLimit;

      while (Date.now() < sessionEnd) {
        await app.telegram.selectChannel(dataSet.telegramGroup);
        const messages = await app.telegram.getNewMessages();

        if (isFirstScan) {
          // Bookmark existing messages so they aren't processed
          messages.forEach((msg) => processedIds.add(msg.id));
          console.log(
            `✅ System Primed: Ignored ${messages.length} existing messages.`,
          );
          isFirstScan = false;
        } else {
          for (const msg of messages) {
            if (processedIds.has(msg.id)) continue;

            const text = msg.text;
            try {
              // regExp raterns
              const mainPattern = dataSet.mainTriggerArr
                .map(escapeRegExp)
                .join("|");
              const firstCorpPattern = dataSet.firstCorpTriggerArr
                .map(escapeRegExp)
                .join("|");
              const sevenCorpPattern = dataSet.sevenCorpTriggerArr
                .map(escapeRegExp)
                .join("|");
              const nineCorpPattern = dataSet.nineCorpTriggerArr
                .map(escapeRegExp)
                .join("|");
              const elevenCorpPattern = dataSet.elevenCorpTriggerArr
                .map(escapeRegExp)
                .join("|");
              const nineteenCorpPattern = dataSet.nineteenCorpTriggerArr
                .map(escapeRegExp)
                .join("|");

              const isMainTrigger = new RegExp(
                `(?<!\\p{L})(${mainPattern})(?!\\p{L})`,
                "iu",
              ).test(text);

              const firstCorpTrigger = new RegExp(
                `(?<!\\p{L})(${firstCorpPattern})(?!\\p{L})`,
                "iu",
              ).test(text);

              const sevenCorpTrigger = new RegExp(
                `(?<!\\p{L})(${sevenCorpPattern})(?!\\p{L})`,
                "iu",
              ).test(text);

              const nineCorpTrigger = new RegExp(
                `(?<!\\p{L})(${nineCorpPattern})(?!\\p{L})`,
                "iu",
              ).test(text);

              const elevenCorpTrigger = new RegExp(
                `(?<!\\p{L})(${elevenCorpPattern})(?!\\p{L})`,
                "iu",
              ).test(text);

              const nineteenCorpTrigger = new RegExp(
                `(?<!\\p{L})(${nineteenCorpPattern})(?!\\p{L})`,
                "iu",
              ).test(text);

              // chanel sending and logging rules
              if (isMainTrigger) {
                await logger.logDataJournal(text);
              }
              else {

                const recipients = [
                  firstCorpTrigger ? dataSet.whatsappFirstCorp : null,
                  sevenCorpTrigger ? dataSet.whatsappSevenCorp : null,
                  nineCorpTrigger ? dataSet.whatsappNineCorp : null,
                  elevenCorpTrigger ? dataSet.whatsappElevenCorp : null,
                  nineteenCorpTrigger ? dataSet.whatsappNineteenCorp : null,
                ].filter((r): r is string => Boolean(r));

                for (const recipient of recipients) {
                  await app.whatsapp.sendMessage(recipient, text);
                }
              }

              processedIds.add(msg.id);
            } catch (e) {
              console.error(`❌ Logic Error:`, e.message);
            }
          }
        }
        await new Promise((resolve) => setTimeout(resolve, 15000));
      }
    } catch (err) {
      console.error("⚠️ Session error. Restarting in 10s...", err.message);
      await new Promise((resolve) => setTimeout(resolve, 10000));
    } finally {
      await context.close();
    }
  }
}

startBridge().catch(console.error);
