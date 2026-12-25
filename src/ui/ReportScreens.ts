import { ReportRequest } from "../models/ReportRequest";
import { ScamReport } from "../models/ScamReport";
import { parseSourceType, SourceType } from "../models/SourceType";
import { UserRole } from "../models/UserRole";
import { AnalyticsScreens } from "./AnalyticsScreens";
import { ExplanationService } from "../services/ExplanationService";
import { ReportService } from "../services/ReportService";
import { isReportableSourceType, isValidReportValue } from "../utils/ReportValidators";
import { ConsolePrompt } from "./ConsolePrompt";

export class ReportScreens {
  public constructor(
    private readonly prompt: ConsolePrompt,
    private readonly reports: ReportService,
    private readonly explanationService: ExplanationService,
    private readonly analyticsScreens: AnalyticsScreens
  ) {}

  public async open(role: UserRole): Promise<void> {
    console.log("--- Reports ---");
    console.log("1. Report Scam");
    console.log("2. My Reports");
    if (role === UserRole.Admin || role === UserRole.Analyst) {
      console.log("3. Review Pending Reports");
      console.log("4. Analytics");
      console.log("5. Back");
    } else {
      console.log("4. Back");
    }

    const choice = (await this.prompt.ask("Enter your choice: ")).trim();
    if (choice === "1") {
      await this.submitReport();
      return;
    }
    if (choice === "2") {
      this.showOwnReports();
      return;
    }
    if (
      choice === "3" &&
      (role === UserRole.Admin || role === UserRole.Analyst)
    ) {
      await this.reviewPendingReports();
      return;
    }
    if (
      choice === "4" &&
      (role === UserRole.Admin || role === UserRole.Analyst)
    ) {
      await this.analyticsScreens.open();
      return;
    }
    if (choice !== "4" && choice !== "5") {
      console.log("Please enter a valid reports option.");
    }
  }

  public async reviewPendingReports(): Promise<void> {
    const pendingReports = this.reports.listPendingReports();
    console.log("--- Pending Reports ---");
    if (pendingReports.length === 0) {
      console.log("No pending reports.");
      return;
    }

    this.printReports(pendingReports);
    const reportId = (await this.prompt.ask("Enter report ID to review: ")).trim();
    if (reportId === "") {
      return;
    }

    await this.showReviewAdvice(reportId);

    const decision = (await this.prompt.ask("Confirm or reject (C/R): "))
      .trim()
      .toUpperCase();
    if (decision === "C") {
      const confirmed = this.reports.confirm(reportId);
      console.log(`Report ${confirmed.id} confirmed and added to the blacklist.`);
      return;
    }
    if (decision === "R") {
      const rejected = this.reports.reject(reportId);
      console.log(`Report ${rejected.id} rejected.`);
      return;
    }

    console.log("Please enter C to confirm or R to reject.");
  }

  private async submitReport(): Promise<void> {
    console.log("--- Report Scam ---");
    const sourceType = await this.readReportType();
    if (!sourceType) {
      return;
    }

    const value = await this.readValidValue(sourceType);
    if (value === "") {
      return;
    }

    const description = await this.readRequiredDescription();
    if (description === "") {
      return;
    }

    const report = this.reports.submit(
      new ReportRequest(sourceType, value, description)
    );
    console.log(`Report submitted. Report ID: ${report.id}. Status: ${report.status}`);
  }

  private showOwnReports(): void {
    const ownReports = this.reports.listOwnReports();
    console.log("--- My Reports ---");
    if (ownReports.length === 0) {
      console.log("No reports found.");
      return;
    }

    this.printReports(ownReports);
  }

  private async readReportType(): Promise<SourceType | undefined> {
    while (!this.prompt.hasEnded()) {
      const rawType = (
        await this.prompt.ask("Enter type (EMAIL, PHONE, URL, PAYMENT_ID): ")
      ).trim();
      if (this.prompt.hasEnded()) {
        return undefined;
      }

      try {
        const sourceType = parseSourceType(rawType);
        if (isReportableSourceType(sourceType)) {
          return sourceType;
        }
      } catch {
        console.log("Report type must be EMAIL, PHONE, URL, or PAYMENT_ID.");
        continue;
      }

      console.log("Report type must be EMAIL, PHONE, URL, or PAYMENT_ID.");
    }

    return undefined;
  }

  private async readValidValue(sourceType: SourceType): Promise<string> {
    while (!this.prompt.hasEnded()) {
      const value = (await this.prompt.ask("Enter value: ")).trim();
      if (this.prompt.hasEnded()) {
        return "";
      }
      if (isValidReportValue(sourceType, value)) {
        return value;
      }

      console.log("Report value does not match the selected type.");
    }

    return "";
  }

  private async readRequiredDescription(): Promise<string> {
    while (!this.prompt.hasEnded()) {
      const description = (await this.prompt.ask("Enter description: ")).trim();
      if (this.prompt.hasEnded()) {
        return "";
      }
      if (description !== "") {
        return description;
      }

      console.log("Report description is required.");
    }

    return "";
  }

  private async showReviewAdvice(reportId: string): Promise<void> {
    const report = this.reports.getPendingReport(reportId);
    const advice = await this.explanationService.reviewReport(report);
    console.log("--- AI Review Assistant ---");
    console.log(`Suggested Category: ${advice.category}`);
    console.log(advice.explanation);
    console.log(`Recommendation: ${advice.reviewRecommendation}`);
    console.log(`Blacklist source: ${advice.shouldBlacklist ? "Yes" : "No"}`);
    console.log(advice.reason);
    console.log("The analyst always makes the final decision.");
  }

  private printReports(reports: ScamReport[]): void {
    for (const report of reports) {
      console.log(
        `${report.id} | ${report.sourceType} | ${report.value} | ${report.status} | ${report.description}`
      );
    }
  }
}
