import { dataSet } from "./../utils/triggers";
import { chromium } from "@playwright/test";
import { App } from "../pages/app";
import { ExcelLogger } from "../utils/excel.logger";
import { CSVLogger } from "../utils/csv.logger";
import path from "path";
import { findTriggerInText } from "../utils/escapeRegExp";

async function startBridge() {
  const userDataDir = path.join(process.cwd(), ".browser-session");
  const logger = new ExcelLogger();
  const csvLogger = new CSVLogger();
  const processedIds = new Set<string>();
  let isFirstScan = true;

  const TOTAL_DURATION = 24 * 60 * 60 * 1000;
  const RESTART_INTERVAL = 3 * 60 * 60 * 1000;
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
          messages.forEach((msg) => processedIds.add(msg.id));
          console.log(`✅ System Primed: Ignored ${messages.length} messages.`);
          isFirstScan = false;
        } else {
          for (const msg of messages) {
            if (processedIds.has(msg.id)) continue;

            // Normalize text: replace non-breaking spaces and fix whitespace
            const cleanText = (msg.text || "")
              .split("\n")
              .map((line) =>
                line
                  .replace(/\u00A0/g, " ")
                  .replace(/[ \t]+/g, " ")
                  .trim(),
              )
              .filter((line) => line.length > 0)
              .join("\n");

            try {
              const mainMatch = findTriggerInText(
                [...dataSet.mainTriggerArr],
                cleanText,
              );
              const isMainTrigger = Boolean(mainMatch);

              const firstMatch = findTriggerInText(
                dataSet.firstCorpTriggerArr,
                cleanText,
              );
              const sevenMatch = findTriggerInText(
                dataSet.sevenCorpTriggerArr,
                cleanText,
              );
              const nineMatch = findTriggerInText(
                dataSet.nineCorpTriggerArr,
                cleanText,
              );
              const elevenMatch = findTriggerInText(
                dataSet.elevenCorpTriggerArr,
                cleanText,
              );
              const nineteenMatch = findTriggerInText(
                dataSet.nineteenCorpTriggerArr,
                cleanText,
              );

              if (isMainTrigger) {
                console.log(`📌 Journal: matched (${mainMatch}). id=${msg.id}`);
                await logger.parseAndLogExcel(cleanText);
                await csvLogger.parseAndLogCSV(cleanText);
              }

              const recipients = [
                firstMatch ? dataSet.whatsappFirstCorp : null,
                sevenMatch ? dataSet.whatsappSevenCorp : null,
                nineMatch ? dataSet.whatsappNineCorp : null,
                elevenMatch ? dataSet.whatsappElevenCorp : null,
                nineteenMatch ? dataSet.whatsappNineteenCorp : null,
              ].filter((r): r is string => Boolean(r));

              const uniqueRecipients = [...new Set(recipients)];

              console.log(
                `🎯 Triggers: id=${msg.id} main=${isMainTrigger} first=${Boolean(firstMatch)}(${firstMatch}) seven=${Boolean(sevenMatch)}(${sevenMatch}) recipients=${uniqueRecipients.length}`,
              );

              for (const recipient of uniqueRecipients) {
                try {
                  await app.whatsapp.sendMessage(recipient, cleanText);
                  console.log(`✅ WhatsApp: done -> ${recipient}`);
                } catch (sendErr) {
                  console.error(
                    `❌ Send Error to ${recipient}:`,
                    sendErr.message,
                  );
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
