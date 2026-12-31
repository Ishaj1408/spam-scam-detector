import { AppError } from "../errors/AppError";
import { PendingReviewItem, ReviewerDashboard, UserDashboard } from "../models/Dashboard";
import { InboxNotification } from "../models/InboxNotification";
import { ListKind } from "../models/ListKind";
import { ScamReport } from "../models/ScamReport";
import { UserRole } from "../models/UserRole";
import { Verdict } from "../models/Verdict";
import { AnalyticsService } from "./AnalyticsService";
import { CheckHistoryService } from "./CheckHistoryService";
import { NotificationService } from "./NotificationService";
import { ReportService } from "./ReportService";
import { SessionService } from "./SessionService";
import { SourceListService } from "./SourceListService";

const RECENT_LIMIT = 5;
const USER_QUICK_ACTIONS = [
  "Check Email",
  "Check Message",
  "Check Number",
  "Check URL",
  "Check Payment ID",
];

export class DashboardService {
  public constructor(
    private readonly sessions: SessionService,
    private readonly checkHistory: CheckHistoryService,
    private readonly reports: ReportService,
    private readonly notifications: NotificationService,
    private readonly sourceLists: SourceListService,
    private readonly analytics: AnalyticsService,
    private readonly pendingReviewDays: number,
    private readonly clock: () => Date = () => new Date()
  ) {}

  public currentRole(): UserRole {
    return this.sessions.requireUser().role;
  }

  public unreadAlerts(): InboxNotification[] {
    return this.notifications.unreadForCurrentUser();
  }

  public markAlertsRead(): void {
    this.notifications.markCurrentUserRead();
  }

  public userDashboard(): UserDashboard {
    this.assertRole(UserRole.User, "Only a user can open the user dashboard.");
    const recentChecks = this.checkHistory.listOwnChecks().slice(0, RECENT_LIMIT);
    const reports = this.reports.listOwnReports();
    const recentReports = reports.slice(-RECENT_LIMIT).reverse();
    return new UserDashboard(
      recentChecks,
      recentReports,
      this.unreadAlerts(),
      USER_QUICK_ACTIONS
    );
  }

  public reviewerDashboard(): ReviewerDashboard {
    const role = this.currentRole();
    if (role !== UserRole.Admin && role !== UserRole.Analyst) {
      throw new AppError("Only an admin or analyst can open the reviewer dashboard.");
    }

    const pendingReviews = this.reports
      .listPendingReports()
      .map((report) => new PendingReviewItem(report, this.isOverdue(report)));
    const today = this.today();
    const highRiskToday = [
      ...this.analytics.filterChecks({
        fromDate: today,
        toDate: today,
        verdict: Verdict.Spam,
        category: "",
      }),
      ...this.analytics.filterChecks({
        fromDate: today,
        toDate: today,
        verdict: Verdict.Scam,
        category: "",
      }),
    ]
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
      .slice(0, RECENT_LIMIT);
    const newlyBlacklisted = [...this.sourceLists.listEntries(ListKind.Blacklist)]
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
      .slice(0, RECENT_LIMIT);
    const topCategoriesThisWeek = this.analytics
      .categoryDistribution({
        fromDate: this.weekStartDate(),
        toDate: "",
        verdict: "",
        category: "",
      })
      .slice(0, RECENT_LIMIT);

    return new ReviewerDashboard(
      pendingReviews,
      highRiskToday,
      newlyBlacklisted,
      topCategoriesThisWeek,
      this.pendingReviewDays
    );
  }

  private isOverdue(report: ScamReport): boolean {
    const cutoff =
      this.clock().getTime() - this.pendingReviewDays * 24 * 60 * 60 * 1000;
    return new Date(report.createdAt).getTime() < cutoff;
  }

  private today(): string {
    return this.clock().toISOString().slice(0, 10);
  }

  private weekStartDate(): string {
    const start = new Date(this.clock());
    const day = start.getUTCDay();
    const daysFromMonday = day === 0 ? 6 : day - 1;
    start.setUTCDate(start.getUTCDate() - daysFromMonday);
    start.setUTCHours(0, 0, 0, 0);
    return start.toISOString().slice(0, 10);
  }

  private assertRole(expectedRole: UserRole, message: string): void {
    if (this.currentRole() !== expectedRole) {
      throw new AppError(message);
    }
  }
}
