import ExcelJS from "exceljs";
import path from "path";
import fs from "fs";

export class ExcelLogger {
  private filePath = path.join(process.cwd(), "test-results", "alpha_logs.xlsx");

  constructor() {
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  }

  /**
   * Parses specific data from message and saves it to Excel
   * @param message The cleaned message text from Telegram
   */
  async parseAndLogExcel(message: string) {
    // --- STEP 1: PARSING DATA ---
    // Extract Message Date (e.g., 30-03-2026)
    const dateMatch = message.match(/Дата:\s*([\d-]+)/i);
    const msgDate = dateMatch ? dateMatch[1] : new Date().toLocaleDateString();

    // Extract "Lightning" trigger and its version/suffix
    const lightningMatch = message.match(/(Молния\s*[\d\s()А-Яа-я]*)/iu);
    const typeValue = lightningMatch ? lightningMatch[1].trim() : "Unknown";

    // Extract Route data after "МАРШРУТ:" label
    const routeMatch = message.match(/МАРШРУТ:\s*(.*)/i);
    const routeValue = routeMatch ? routeMatch[1].trim() : "Not specified";

    const workbook = new ExcelJS.Workbook();
    let worksheet: ExcelJS.Worksheet;

    try {
      // --- STEP 2: FILE HANDLING ---
      if (fs.existsSync(this.filePath)) {
        await workbook.xlsx.readFile(this.filePath);
        worksheet = workbook.getWorksheet("Journal") || workbook.addWorksheet("Journal");
      } else {
        worksheet = workbook.addWorksheet("Journal");
        // Initialize headers for a new file
        worksheet.columns = [
          { header: "Message Date", key: "msgDate", width: 18 },
          { header: "Type (Lightning)", key: "type", width: 22 },
          { header: "Route Details", key: "route", width: 45 },
          { header: "Log Time", key: "logTime", width: 15 }
        ];
        worksheet.getRow(1).font = { bold: true };
      }

      // --- STEP 3: ADD DATA ROW ---
      worksheet.addRow({
        msgDate: msgDate,
        type: typeValue,
        route: routeValue,
        logTime: new Date().toLocaleTimeString()
      });

      // --- STEP 4: SAVE FILE ---
      await workbook.xlsx.writeFile(this.filePath);
      console.log(`📊 Excel Update: [${typeValue}] on route [${routeValue}]`);

    } catch (error) {
      console.error("❌ Excel Processing Error:", error.message);
      // Fallback: Save to emergency text file if Excel is locked
      const emergencyPath = path.join(process.cwd(), "test-results", "emergency_log.txt");
      fs.appendFileSync(emergencyPath, `[${new Date().toISOString()}] PARSED: ${msgDate} | ${typeValue} | ${routeValue}\n`);
    }
  }
}