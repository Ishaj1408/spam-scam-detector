import { AnalyticsRow } from "../models/AnalyticsRow";
import { DetectionCheck } from "../models/DetectionCheck";
import { InboxNotification } from "../models/InboxNotification";
import { ReviewerDashboard, UserDashboard } from "../models/Dashboard";
import { ScamReport } from "../models/ScamReport";
import { SourceListEntry } from "../models/SourceListEntry";
import { UserRole } from "../models/UserRole";
import { DashboardService } from "../services/DashboardService";

export class DashboardScreens {
  public constructor(private readonly dashboards: DashboardService) {}

  public showAfterLogin(): void {
    const role = this.dashboards.currentRole();
    if (role === UserRole.User) {
      this.printUserDashboard(this.dashboards.userDashboard());
    } else {
      this.printUnreadAlerts(this.dashboards.unreadAlerts());
      this.printReviewerDashboard(this.dashboards.reviewerDashboard(), role);
    }

    this.dashboards.markAlertsRead();
  }

  private printUserDashboard(dashboard: UserDashboard): void {
    this.printUnreadAlerts(dashboard.unreadAlerts);
    console.log("--- USER DASHBOARD ---");
    this.printChecks("Recent checks and verdicts", dashboard.recentChecks);
    this.printReports("Reports submitted", dashboard.reports);
    console.log("Unread alerts");
    if (dashboard.unreadAlerts.length === 0) {
      console.log("No unread alerts.");
    } else {
      for (const notification of dashboard.unreadAlerts) {
        console.log(
          `${notification.alertType} | ${notification.relatedId} | ${notification.message}`
        );
      }
    }
    console.log("Quick actions");
    dashboard.quickActions.forEach((action, index) => {
      console.log(`${index + 1}. ${action}`);
    });
  }

  private printReviewerDashboard(
    dashboard: ReviewerDashboard,
    role: UserRole
  ): void {
    const title = role === UserRole.Admin ? "ADMIN DASHBOARD" : "ANALYST DASHBOARD";
    console.log(`--- ${title} ---`);
    console.log("Reports pending review");
    if (dashboard.pendingReviews.length === 0) {
      console.log("No pending reports.");
    } else {
      for (const item of dashboard.pendingReviews) {
        const reminder = item.overdue
          ? ` | Pending more than ${dashboard.pendingReviewDays} days`
          : "";
        console.log(
          `${item.report.id} | ${item.report.sourceType} | ${item.report.value} | ${item.report.status}${reminder}`
        );
      }
    }

    this.printChecks("High-risk detections today", dashboard.highRiskToday);
    this.printBlacklist(dashboard.newlyBlacklisted);
    this.printCategories(dashboard.topCategoriesThisWeek);
  }

  private printUnreadAlerts(unreadAlerts: InboxNotification[]): void {
    if (unreadAlerts.length === 0) {
      return;
    }

    console.log("--- Unread Notifications ---");
    for (const notification of unreadAlerts) {
      console.log(
        `${notification.alertType} | ${notification.relatedId} | ${notification.message}`
      );
    }
  }

  private printChecks(title: string, checks: DetectionCheck[]): void {
    console.log(title);
    if (checks.length === 0) {
      console.log("No checks found.");
      return;
    }

    for (const check of checks) {
      const source = check.sourceValue === "" ? check.inputType : check.sourceValue;
      console.log(
        `${check.id} | ${check.inputType} | ${source} | ${check.verdict} | ${check.score}`
      );
    }
  }

  private printReports(title: string, reports: ScamReport[]): void {
    console.log(title);
    if (reports.length === 0) {
      console.log("No reports found.");
      return;
    }

    for (const report of reports) {
      console.log(
        `${report.id} | ${report.sourceType} | ${report.value} | ${report.status}`
      );
    }
  }

  private printBlacklist(entries: SourceListEntry[]): void {
    console.log("Newly blacklisted sources");
    if (entries.length === 0) {
      console.log("No blacklist entries found.");
      return;
    }

    for (const entry of entries) {
      console.log(`${entry.id} | ${entry.sourceType} | ${entry.value} | ${entry.createdAt}`);
    }
  }

  private printCategories(rows: AnalyticsRow[]): void {
    console.log("Top scam categories this week");
    if (rows.length === 0) {
      console.log("No data found.");
      return;
    }

    for (const row of rows) {
      console.log(`${row.label} | ${row.count}`);
    }
  }
}
