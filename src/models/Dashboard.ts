import { AnalyticsRow } from "./AnalyticsRow";
import { DetectionCheck } from "./DetectionCheck";
import { InboxNotification } from "./InboxNotification";
import { ScamReport } from "./ScamReport";
import { SourceListEntry } from "./SourceListEntry";

export class PendingReviewItem {
  public constructor(
    public readonly report: ScamReport,
    public readonly overdue: boolean
  ) {}
}

export class UserDashboard {
  public constructor(
    public readonly recentChecks: DetectionCheck[],
    public readonly reports: ScamReport[],
    public readonly unreadAlerts: InboxNotification[],
    public readonly quickActions: string[]
  ) {}
}

export class ReviewerDashboard {
  public constructor(
    public readonly pendingReviews: PendingReviewItem[],
    public readonly highRiskToday: DetectionCheck[],
    public readonly newlyBlacklisted: SourceListEntry[],
    public readonly topCategoriesThisWeek: AnalyticsRow[],
    public readonly pendingReviewDays: number
  ) {}
}
