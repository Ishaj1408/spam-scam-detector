import fs from "fs";
import os from "os";
import path from "path";
import { AnalyticsRow } from "../../src/models/AnalyticsRow";
import { CsvExporter } from "../../src/utils/CsvExporter";

describe("CsvExporter", () => {
  it("neutralizes spreadsheet formula prefixes", () => {
    const exportDirectory = fs.mkdtempSync(path.join(os.tmpdir(), "csv-export-"));
    const filePath = path.join(exportDirectory, "formula.csv");

    new CsvExporter().write(filePath, ["label", "count", "detail"], [
      new AnalyticsRow("=1+1", 1, "+91 90000 00000"),
    ]);

    const csv = fs.readFileSync(filePath, "utf8");
    expect(csv).toContain("'=1+1");
    expect(csv).toContain("'+91 90000 00000");
    expect(csv).not.toContain("\n=1+1");

    fs.rmSync(exportDirectory, { recursive: true, force: true });
  });
});
