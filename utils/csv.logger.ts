import path from "path";
import fs from "fs";

export class CSVLogger {
  private filePath = path.join(process.cwd(), "test-results", "alpha_logs.csv");

  constructor() {
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    // Initialize CSV with headers if it doesn't exist
    if (!fs.existsSync(this.filePath)) {
      const headers = "System Date,System Time,Msg Date,Type,Route,Raw Preview\n";
      fs.writeFileSync(this.filePath, headers, "utf8");
    }
  }

  async parseAndLogCSV(message: string) {
    try {
      // 1. DATA PARSING (Regex Logic)
      // Extract date like "30-03-2026"
      const dateMatch = message.match(/Дата:\s*([\d-]+)/i);
      const msgDate = dateMatch ? dateMatch[1] : "N/A";

      // Extract "Молния" followed by any numbers/brackets
      const lightningMatch = message.match(/(Молния\s*[\d\s()А-Яа-я]*)/iu);
      const typeValue = lightningMatch ? lightningMatch[1].trim() : "Other";

      // Extract Route after "МАРШРУТ:" until the end of the line
      const routeMatch = message.match(/МАРШРУТ:\s*(.*)/i);
      const routeValue = routeMatch ? routeMatch[1].trim() : "Not Found";

      // 2. PREPARE CSV LINE
      const sysDate = new Date().toLocaleDateString();
      const sysTime = new Date().toLocaleTimeString();
      
      // Clean values from commas to prevent CSV breakage
      const cleanRoute = routeValue.replace(/,/g, " ");
      const cleanPreview = message.substring(0, 60).replace(/[\n,]/g, " ");

      const csvLine = `"${sysDate}","${sysTime}","${msgDate}","${typeValue}","${cleanRoute}","${cleanPreview}"\n`;

      // 3. APPEND TO FILE (Synchronous append is safer for logs)
      fs.appendFileSync(this.filePath, csvLine, "utf8");
      
      console.log(`📝 CSV Logged: [${typeValue}] -> [${cleanRoute}]`);
    } catch (error) {
      console.error("❌ CSV Write Error:", error.message);
    }
  }
}