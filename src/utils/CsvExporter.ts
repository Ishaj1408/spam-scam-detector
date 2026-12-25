import fs from "fs";
import path from "path";
import { AnalyticsRow } from "../models/AnalyticsRow";

export class CsvExporter {
  public write(filePath: string, headers: string[], rows: AnalyticsRow[]): string {
    const directory = path.dirname(filePath);
    fs.mkdirSync(directory, { recursive: true });
    const lines = [
      headers.join(","),
      ...rows.map((row) =>
        [row.label, String(row.count), row.detail]
          .map((value) => this.escape(value))
          .join(",")
      ),
    ];
    fs.writeFileSync(filePath, `${lines.join("\n")}\n`, "utf8");
    return filePath;
  }

  private escape(value: string): string {
    if (value.includes(",") || value.includes("\"") || value.includes("\n")) {
      return `"${value.replace(/"/g, "\"\"")}"`;
    }

    return value;
  }
}
