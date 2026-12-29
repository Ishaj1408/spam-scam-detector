import { AppError } from "../errors/AppError";
import { ReportRequest } from "../models/ReportRequest";
import { ReportStatus } from "../models/ReportStatus";
import { ScamReport } from "../models/ScamReport";
import { UserRole } from "../models/UserRole";
import { ReportCountRepository } from "../repositories/ReportCountRepository";
import { ScamReportRepository } from "../repositories/ScamReportRepository";
import { SqliteDatabase } from "../repositories/SqliteDatabase";
import { isReportableSourceType, isValidReportValue } from "../utils/ReportValidators";
import { normalizeSourceValue } from "../utils/SourceNormalizer";
import { AuditAction } from "../models/AuditAction";
import { AuditService } from "./AuditService";
import { NotificationService } from "./NotificationService";
import { SessionService } from "./SessionService";
import { SourceListService } from "./SourceListService";

export class ReportService {
  public constructor(
    private readonly reports: ScamReportRepository,
    private readonly reportCounts: ReportCountRepository,
    private readonly sourceLists: SourceListService,
    private readonly sessions: SessionService,
    private readonly database: SqliteDatabase,
    private readonly duplicateWindowHours: number,
    private readonly clock: () => Date = () => new Date(),
    private readonly notifications?: NotificationService,
    private readonly reportCountThreshold = 3,
    private readonly audit?: AuditService
  ) {}

  public submit(request: ReportRequest): ScamReport {
    const reporter = this.sessions.requireUser();
    this.assertValidRequest(request);

    const normalizedValue = normalizeSourceValue(request.sourceType, request.value);
    this.assertNotDuplicate(request.sourceType, normalizedValue, reporter.id);

    const createdAt = this.clock().toISOString();
    const report = new ScamReport(
      this.reports.nextReportId(),
      request.sourceType,
      normalizedValue,
      request.description.trim(),
      reporter.id,
      ReportStatus.Pending,
      "",
      createdAt,
      ""
    );
    this.database.runInTransaction(() => {
      this.reports.save(report);
      this.reportCounts.saveReport(
        request.sourceType,
        normalizedValue,
        reporter.id,
        createdAt
      );
    });
    const reportCount = this.reportCounts.countReports(
      request.sourceType,
      normalizedValue
    );
    if (reportCount > this.reportCountThreshold) {
      this.notifySafely(() =>
        this.notifications?.notifyReportThreshold(report, reportCount)
      );
    }
    this.audit?.record(
      AuditAction.ReportSubmit,
      report.id,
      `${report.sourceType} ${report.value}`
    );
    return report;
  }

  public listOwnReports(): ScamReport[] {
    return this.reports.listByReporter(this.sessions.requireUser().id);
  }

  public listPendingReports(): ScamReport[] {
    this.assertCanReview();
    return this.reports.listByStatus(ReportStatus.Pending);
  }

  public getPendingReport(reportId: string): ScamReport {
    this.assertCanReview();
    return this.requirePendingReport(reportId);
  }

  public confirm(reportId: string): ScamReport {
    const reviewer = this.assertCanReview();
    const report = this.requirePendingReport(reportId);
    const confirmed = this.database.runInTransaction(() => {
      this.sourceLists.ensureBlacklisted(
        report.sourceType,
        report.value,
        `Confirmed report ${report.id}`
      );
      return this.review(report, ReportStatus.Confirmed, reviewer.id);
    });
    this.notifySafely(() => this.notifications?.notifyReportStatus(confirmed));
    this.notifySafely(() => this.notifications?.notifyBlacklistUpdate(confirmed));
    this.audit?.record(AuditAction.ReportConfirm, confirmed.id, "Report confirmed");
    return confirmed;
  }

  public reject(reportId: string): ScamReport {
    const reviewer = this.assertCanReview();
    const report = this.requirePendingReport(reportId);
    const rejected = this.review(report, ReportStatus.Rejected, reviewer.id);
    this.notifySafely(() => this.notifications?.notifyReportStatus(rejected));
    this.audit?.record(AuditAction.ReportReject, rejected.id, "Report rejected");
    return rejected;
  }

  private review(
    report: ScamReport,
    status: ReportStatus,
    reviewerId: string
  ): ScamReport {
    const reviewed = new ScamReport(
      report.id,
      report.sourceType,
      report.value,
      report.description,
      report.reportedBy,
      status,
      reviewerId,
      report.createdAt,
      this.clock().toISOString()
    );
    this.reports.update(reviewed);
    return reviewed;
  }

  private assertValidRequest(request: ReportRequest): void {
    if (!isReportableSourceType(request.sourceType)) {
      throw new AppError("Report type must be EMAIL, PHONE, URL, or PAYMENT_ID.");
    }
    if (!isValidReportValue(request.sourceType, request.value)) {
      throw new AppError("Report value does not match the selected type.");
    }
    if (request.description.trim() === "") {
      throw new AppError("Report description is required.");
    }
  }

  private assertNotDuplicate(
    sourceType: ReportRequest["sourceType"],
    value: string,
    reporterId: string
  ): void {
    const windowStart = new Date(
      this.clock().getTime() - this.duplicateWindowHours * 60 * 60 * 1000
    );
    const duplicate = this.reports.findRecentDuplicate(
      sourceType,
      value,
      reporterId,
      windowStart.toISOString()
    );
    if (duplicate.found) {
      throw new AppError("You already reported this source recently.");
    }
  }

  private requirePendingReport(reportId: string): ScamReport {
    const lookup = this.reports.findById(reportId);
    if (!lookup.found) {
      throw new AppError(`Report ${reportId} was not found.`);
    }

    const report = lookup.getValue();
    if (report.status !== ReportStatus.Pending) {
      throw new AppError(`Report ${reportId} has already been reviewed.`);
    }

    return report;
  }

  private assertCanReview() {
    const user = this.sessions.requireUser();
    if (user.role !== UserRole.Admin && user.role !== UserRole.Analyst) {
      throw new AppError("Only an admin or analyst can review reports.");
    }

    return user;
  }

  private notifySafely(notify: () => void): void {
    try {
      notify();
    } catch {
      // Notification delivery is best-effort after the report write.
    }
  }
}
