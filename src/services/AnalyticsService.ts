import path from "path";
import { AppError } from "../errors/AppError";
import { AnalyticsRow } from "../models/AnalyticsRow";
import { DetectionCheck } from "../models/DetectionCheck";
import { UserRole } from "../models/UserRole";
import {
  CheckFilters,
  DetectionCheckRepository,
} from "../repositories/DetectionCheckRepository";
import { ReportAnalyticsRepository } from "../repositories/ReportAnalyticsRepository";
import { CsvExporter } from "../utils/CsvExporter";
import { AuditAction } from "../models/AuditAction";
import { AuditService } from "./AuditService";
import { SessionService } from "./SessionService";

export class AnalyticsService {
  public constructor(
    private readonly checks: DetectionCheckRepository,
    private readonly reports: ReportAnalyticsRepository,
    private readonly sessions: SessionService,
    private readonly csvExporter: CsvExporter = new CsvExporter(),
    private readonly exportDirectory = path.join("data", "exports"),
    private readonly clock: () => Date = () => new Date(),
    private readonly audit?: AuditService
  ) {}

  public mostReportedSources(): AnalyticsRow[] {
    this.assertCanViewAnalytics();
    return [
      ...this.reports.mostReportedNumbers(10).map(
        (row) => new AnalyticsRow(`PHONE ${row.label}`, row.count)
      ),
      ...this.reports.mostReportedDomains(10).map(
        (row) => new AnalyticsRow(`DOMAIN ${row.label}`, row.count)
      ),
    ];
  }

  public categoryDistribution(filters: CheckFilters): AnalyticsRow[] {
    this.assertCanViewAnalytics();
    return this.checks.countByCategory(filters);
  }

  public verdictCounts(filters: CheckFilters): AnalyticsRow[] {
    this.assertCanViewAnalytics();
    return this.checks.countByVerdict(filters);
  }

  public dailyTrends(filters: CheckFilters): AnalyticsRow[] {
    this.assertCanViewAnalytics();
    return this.checks.countByDay(filters);
  }

  public weeklyTrends(filters: CheckFilters): AnalyticsRow[] {
    this.assertCanViewAnalytics();
    return this.checks.countByWeek(filters);
  }

  public risingCategories(): AnalyticsRow[] {
    this.assertCanViewAnalytics();
    const weekStart = this.startOfWeek(this.clock());
    const previousWeekStart = new Date(weekStart.getTime() - 7 * 24 * 60 * 60 * 1000);
    return this.checks.risingCategoryThisWeek(
      weekStart.toISOString(),
      previousWeekStart.toISOString()
    );
  }

  public topTriggeredRules(filters: CheckFilters): AnalyticsRow[] {
    this.assertCanViewAnalytics();
    return this.checks.topTriggeredRules(filters);
  }

  public blacklistCandidates(): AnalyticsRow[] {
    this.assertCanViewAnalytics();
    return this.reports.blacklistCandidates(10);
  }

  public filterChecks(filters: CheckFilters): DetectionCheck[] {
    this.assertCanViewAnalytics();
    return this.checks.listFiltered(filters);
  }

  public exportReport(reportName: string, rows: AnalyticsRow[]): string {
    this.assertCanViewAnalytics();
    const stamp = this.clock().toISOString().slice(0, 10);
    const filePath = path.join(this.exportDirectory, `${reportName}-${stamp}.csv`);
    const exportedPath = this.csvExporter.write(
      filePath,
      ["label", "count", "detail"],
      rows
    );
    this.audit?.record(AuditAction.AnalyticsExport, reportName, exportedPath);
    return exportedPath;
  }

  public emptyFilters(): CheckFilters {
    return { fromDate: "", toDate: "", verdict: "", category: "" };
  }

  private startOfWeek(value: Date): Date {
    const start = new Date(value);
    const day = start.getUTCDay();
    const daysFromMonday = day === 0 ? 6 : day - 1;
    start.setUTCDate(start.getUTCDate() - daysFromMonday);
    start.setUTCHours(0, 0, 0, 0);
    return start;
  }

  private assertCanViewAnalytics(): void {
    const user = this.sessions.requireUser();
    if (user.role !== UserRole.Admin && user.role !== UserRole.Analyst) {
      throw new AppError("Only an admin or analyst can view analytics.");
    }
  }
}
