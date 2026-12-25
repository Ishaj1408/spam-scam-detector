import { AlertEvent } from "../models/AlertEvent";
import { AlertType } from "../models/AlertType";
import { DetectionResult } from "../models/DetectionResult";
import { InboxNotification } from "../models/InboxNotification";
import { ReportStatus } from "../models/ReportStatus";
import { ScamReport } from "../models/ScamReport";
import { UserRole } from "../models/UserRole";
import { Verdict } from "../models/Verdict";
import { AlertPublisher } from "../notifications/AlertPublisher";
import { NotificationRepository } from "../repositories/NotificationRepository";
import { ScamReportRepository } from "../repositories/ScamReportRepository";
import { UserRepository } from "../repositories/UserRepository";
import { SessionService } from "./SessionService";

export class NotificationService {
  public constructor(
    private readonly publisher: AlertPublisher,
    private readonly notifications: NotificationRepository,
    private readonly users: UserRepository,
    private readonly reports: ScamReportRepository,
    private readonly sessions: SessionService,
    private readonly pendingReviewDays: number,
    private readonly clock: () => Date = () => new Date()
  ) {}

  public notifyHighRisk(result: DetectionResult): void {
    if (result.verdict !== Verdict.SpamScam || !this.sessions.isActive()) {
      return;
    }

    const user = this.sessions.requireUser();
    this.publisher.publish(
      AlertEvent.highRisk(
        user.id,
        result.verdict,
        result.score,
        this.clock().toISOString()
      )
    );
  }

  public notifyReportStatus(report: ScamReport): void {
    this.publisher.publish(
      new AlertEvent(
        report.reportedBy,
        AlertType.ReportStatus,
        report.id,
        report.status,
        0,
        `Report ${report.id} is now ${report.status}.`,
        this.clock().toISOString()
      )
    );
  }

  public notifyReportThreshold(report: ScamReport, reportCount: number): void {
    this.notifyReviewers(
      AlertType.ReportThreshold,
      report.id,
      `${report.sourceType} ${report.value} was reported by ${reportCount} users.`
    );
  }

  public notifyBlacklistUpdate(report: ScamReport): void {
    this.notifyReviewers(
      AlertType.BlacklistUpdate,
      report.id,
      `${report.value} was added to the blacklist from report ${report.id}.`
    );
  }

  public raisePendingReminders(): void {
    const cutoff = new Date(
      this.clock().getTime() - this.pendingReviewDays * 24 * 60 * 60 * 1000
    );
    const overdueReports = this.reports
      .listByStatus(ReportStatus.Pending)
      .filter((report) => new Date(report.createdAt) < cutoff);

    for (const reviewer of this.reviewers()) {
      for (const report of overdueReports) {
        if (
          this.notifications.hasAlert(
            reviewer.id,
            AlertType.PendingReview,
            report.id
          )
        ) {
          continue;
        }

        this.publisher.publish(
          new AlertEvent(
            reviewer.id,
            AlertType.PendingReview,
            report.id,
            ReportStatus.Pending,
            0,
            `Report ${report.id} has been pending for more than ${this.pendingReviewDays} days.`,
            this.clock().toISOString()
          )
        );
      }
    }
  }

  public unreadForCurrentUser(): InboxNotification[] {
    const user = this.sessions.requireUser();
    if (user.role === UserRole.Admin || user.role === UserRole.Analyst) {
      this.raisePendingReminders();
    }

    return this.notifications.listUnread(user.id);
  }

  public markCurrentUserRead(): void {
    this.notifications.markAllRead(this.sessions.requireUser().id);
  }

  public showUnreadForCurrentUser(): void {
    const unread = this.unreadForCurrentUser();
    if (unread.length === 0) {
      return;
    }

    console.log("--- Unread Notifications ---");
    for (const notification of unread) {
      console.log(this.format(notification));
    }
    this.markCurrentUserRead();
  }

  private notifyReviewers(
    alertType: AlertType,
    relatedId: string,
    message: string
  ): void {
    const createdAt = this.clock().toISOString();
    for (const reviewer of this.reviewers()) {
      this.publisher.publish(
        new AlertEvent(reviewer.id, alertType, relatedId, "", 0, message, createdAt)
      );
    }
  }

  private reviewers() {
    return this.users
      .listAll()
      .filter(
        (user) => user.role === UserRole.Admin || user.role === UserRole.Analyst
      );
  }

  private format(notification: InboxNotification): string {
    return `${notification.alertType} | ${notification.relatedId} | ${notification.message}`;
  }
}
