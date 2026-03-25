import ExcelJS from "exceljs";
import path from "path";
import fs from "fs";

export class ExcelLogger {
  private filePath = path.join(
    process.cwd(),
    "test-results",
    "alpha_logs.xlsx",
  );

  constructor() {
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  async logDataJournal(message: string) {
    const workbook = new ExcelJS.Workbook();
    let worksheet: ExcelJS.Worksheet;

    try {
      if (fs.existsSync(this.filePath)) {
        await workbook.xlsx.readFile(this.filePath);
        worksheet =
          workbook.getWorksheet("Logs") || workbook.addWorksheet("Logs");
      } else {
        worksheet = workbook.addWorksheet("Logs");
        // Set up headers for a fresh file
        worksheet.getCell("A1").value = "Date";
        worksheet.getCell("B1").value = "Time";
        worksheet.getCell("C1").value = "Message";
        worksheet.getRow(1).font = { bold: true };
      }

      // Find the next empty row
      const lastRow = worksheet.lastRow ? worksheet.lastRow.number : 0;
      const nextRow = lastRow + 1;

      // Set values explicitly to ensure they are captured
      worksheet.getCell(`A${nextRow}`).value = new Date().toLocaleDateString();
      worksheet.getCell(`B${nextRow}`).value = new Date().toLocaleTimeString();
      worksheet.getCell(`C${nextRow}`).value = message;

      // Force a sync write
      await workbook.xlsx.writeFile(this.filePath);

      console.log(`📊 Excel successfully saved: ${this.filePath}`);
    } catch (error) {
      console.error("❌ Excel Write Error:", error.message);
      // Fallback: Log to a simple text file so you don't lose data
      fs.appendFileSync(
        path.join(process.cwd(), "test-results", "emergency_log.txt"),
        `${new Date().toISOString()} - ${message}\n`,
      );
    }
  }
}
