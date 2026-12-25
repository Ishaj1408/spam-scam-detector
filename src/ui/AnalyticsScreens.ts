import { AnalyticsRow } from "../models/AnalyticsRow";
import { CheckFilters } from "../repositories/DetectionCheckRepository";
import { AnalyticsService } from "../services/AnalyticsService";
import { ConsolePrompt } from "./ConsolePrompt";

export class AnalyticsScreens {
  public constructor(
    private readonly prompt: ConsolePrompt,
    private readonly analytics: AnalyticsService
  ) {}

  public async open(): Promise<void> {
    console.log("--- Analytics ---");
    console.log("1. Most reported numbers and domains");
    console.log("2. Scam category distribution");
    console.log("3. Detection counts by verdict");
    console.log("4. Daily and weekly trends");
    console.log("5. Rules that trigger most often");
    console.log("6. Blacklist candidates");
    console.log("7. Filter checks");
    console.log("8. Export last report to CSV");
    console.log("9. Back");

    const choice = (await this.prompt.ask("Enter your choice: ")).trim();
    const filters = this.analytics.emptyFilters();
    if (choice === "1") {
      this.printRows("Most reported sources", this.analytics.mostReportedSources());
      return;
    }
    if (choice === "2") {
      this.printRows("Scam categories", this.analytics.categoryDistribution(filters));
      return;
    }
    if (choice === "3") {
      this.printRows("Verdict counts", this.analytics.verdictCounts(filters));
      return;
    }
    if (choice === "4") {
      this.printRows("Daily trends", this.analytics.dailyTrends(filters));
      this.printRows("Weekly trends", this.analytics.weeklyTrends(filters));
      this.printRows("Rising categories this week", this.analytics.risingCategories());
      return;
    }
    if (choice === "5") {
      this.printRows("Top triggered rules", this.analytics.topTriggeredRules(filters));
      return;
    }
    if (choice === "6") {
      this.printRows("Blacklist candidates", this.analytics.blacklistCandidates());
      return;
    }
    if (choice === "7") {
      await this.filterChecks();
      return;
    }
    if (choice === "8") {
      const filePath = this.analytics.exportReport(
        "verdict-counts",
        this.analytics.verdictCounts(filters)
      );
      console.log(`CSV exported to ${filePath}`);
      return;
    }
    if (choice !== "9") {
      console.log("Please enter a valid analytics option.");
    }
  }

  private async filterChecks(): Promise<void> {
    const filters = await this.readFilters();
    const checks = this.analytics.filterChecks(filters);
    console.log("--- Filtered Checks ---");
    if (checks.length === 0) {
      console.log("No checks found.");
      return;
    }

    for (const check of checks) {
      console.log(
        `${check.id} | ${check.inputType} | ${check.verdict} | ${check.category} | ${check.score}`
      );
    }
  }

  private async readFilters(): Promise<CheckFilters> {
    const fromDate = (await this.prompt.ask("Start date YYYY-MM-DD (blank for any): ")).trim();
    const toDate = (await this.prompt.ask("End date YYYY-MM-DD (blank for any): ")).trim();
    const verdict = (await this.prompt.ask("Verdict (blank for any): ")).trim();
    const category = (await this.prompt.ask("Category (blank for any): ")).trim().toUpperCase();
    return { fromDate, toDate, verdict, category };
  }

  private printRows(title: string, rows: AnalyticsRow[]): void {
    console.log(`--- ${title} ---`);
    if (rows.length === 0) {
      console.log("No data found.");
      return;
    }

    for (const row of rows) {
      const detail = row.detail === "" ? "" : ` | ${row.detail}`;
      console.log(`${row.label} | ${row.count}${detail}`);
    }
  }
}
