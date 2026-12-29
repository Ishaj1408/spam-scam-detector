import { loadRuleConfig } from "../../src/detection/RuleConfig";
import { AppError } from "../../src/errors/AppError";
import { CheckInput } from "../../src/models/CheckInput";
import { DetectionResult } from "../../src/models/DetectionResult";
import { InputType } from "../../src/models/InputType";
import { ListKind } from "../../src/models/ListKind";
import { ReportRequest } from "../../src/models/ReportRequest";
import { RuleHit } from "../../src/models/RuleHit";
import { ScamCategory } from "../../src/models/ScamCategory";
import { SourceType } from "../../src/models/SourceType";
import { UserRole } from "../../src/models/UserRole";
import { Verdict } from "../../src/models/Verdict";
import { AiCheckAnalysis } from "../../src/models/AiCheckAnalysis";
import { AlertPublisher } from "../../src/notifications/AlertPublisher";
import { ConsoleAlertService } from "../../src/notifications/ConsoleAlertService";
import { AnalyticsService } from "../../src/services/AnalyticsService";
import { CheckHistoryService } from "../../src/services/CheckHistoryService";
import { DashboardService } from "../../src/services/DashboardService";
import { DetectionService } from "../../src/services/DetectionService";
import { NotificationService } from "../../src/services/NotificationService";
import { ReportService } from "../../src/services/ReportService";
import { AuthTestContext } from "../helpers/AuthTestContext";

describe("DashboardService", () => {
  let context: AuthTestContext;
  let history: CheckHistoryService;
  let reports: ReportService;
  let notifications: NotificationService;
  let dashboards: DashboardService;

  beforeEach(() => {
    context = new AuthTestContext();
    const ruleConfig = loadRuleConfig();
    notifications = new NotificationService(
      new AlertPublisher([new ConsoleAlertService(context.notifications)]),
      context.notifications,
      context.users,
      context.scamReports,
      context.sessions,
      ruleConfig.pendingReviewDays,
      () => context.now
    );
    history = new CheckHistoryService(
      context.detectionChecks,
      context.sessions,
      () => context.now,
      context.auditService
    );
    reports = new ReportService(
      context.scamReports,
      context.reportCounts,
      context.sourceLists,
      context.sessions,
      context.database,
      ruleConfig.reportDuplicateWindowHours,
      () => context.now,
      notifications,
      ruleConfig.reportCountThreshold,
      context.auditService
    );
    dashboards = new DashboardService(
      context.sessions,
      history,
      reports,
      notifications,
      context.sourceLists,
      new AnalyticsService(
        context.detectionChecks,
        context.reportAnalytics,
        context.sessions,
        undefined,
        "data/exports-test",
        () => context.now,
        context.auditService
      ),
      ruleConfig.pendingReviewDays,
      () => context.now
    );
  });

  afterEach(() => {
    context.close();
  });

  it("shows a user's recent checks, reports, unread alerts, and quick actions", () => {
    context.authService.register("Meenakshi", "meenakshi@test.com", "Password1");
    context.authService.login("meenakshi@test.com", "Password1");
    history.record(
      new CheckInput(InputType.Email, "support@paypa1-secure.com", "Hi", "Body"),
      spamResult(),
      phishingAnalysis()
    );
    reports.submit(
      new ReportRequest(SourceType.Phone, "+91 90000 00000", "Asked for OTP")
    );
    new DetectionService(
      loadRuleConfig(),
      context.sourceLists,
      context.reportCounts,
      context.sessions,
      notifications
    ).detect(
      new CheckInput(
        InputType.Email,
        "support@paypa1-secure.com",
        "Your account is suspended",
        "Click http://bit.ly/x9Kd to verify now or lose access."
      )
    );

    const dashboard = dashboards.userDashboard();
    expect(dashboard.recentChecks).toHaveLength(1);
    expect(dashboard.recentChecks[0].verdict).toBe(Verdict.Scam);
    expect(dashboard.reports[0].status).toBe("PENDING");
    expect(dashboard.unreadAlerts.length).toBeGreaterThan(0);
    expect(dashboard.quickActions).toEqual([
      "Check Email",
      "Check Message",
      "Check Number",
      "Check URL",
      "Check Payment ID",
    ]);
  });

  it("blocks a user from opening the reviewer dashboard", () => {
    context.authService.register("Meenakshi", "meenakshi@test.com", "Password1");
    context.authService.login("meenakshi@test.com", "Password1");

    expect(() => dashboards.reviewerDashboard()).toThrow(AppError);
  });

  it("shows pending reminders, high-risk checks, blacklist entries, and weekly categories", () => {
    context.authService.register("Meenakshi", "meenakshi@test.com", "Password1");
    context.authService.login("meenakshi@test.com", "Password1");
    history.record(
      new CheckInput(InputType.Email, "support@paypa1-secure.com", "Hi", "Body"),
      spamResult(),
      phishingAnalysis()
    );
    reports.submit(
      new ReportRequest(SourceType.Phone, "+91 90000 00000", "Asked for OTP")
    );

    context.authService.login("admin@spamscam.local", "Admin1234");
    context.sourceLists.addEntry(
      ListKind.Blacklist,
      SourceType.Phone,
      "+91 90000 00000",
      "Confirmed scam number"
    );

    const sameDayDashboard = dashboards.reviewerDashboard();
    expect(sameDayDashboard.highRiskToday).toHaveLength(1);
    expect(sameDayDashboard.pendingReviews[0].overdue).toBe(false);

    context.authService.login("meenakshi@test.com", "Password1");
    for (let index = 0; index < 6; index += 1) {
      history.record(
        new CheckInput(
          InputType.Email,
          `support${index}@paypa1-secure.com`,
          "Hi",
          "Body"
        ),
        spamResult(),
        phishingAnalysis()
      );
    }
    context.authService.login("admin@spamscam.local", "Admin1234");
    expect(dashboards.reviewerDashboard().highRiskToday).toHaveLength(5);

    context.now = new Date("2026-12-25T00:00:00.000Z");
    context.authService.login("admin@spamscam.local", "Admin1234");
    const dashboard = dashboards.reviewerDashboard();
    expect(dashboard.pendingReviews).toHaveLength(1);
    expect(dashboard.pendingReviews[0].overdue).toBe(true);
    expect(dashboard.highRiskToday).toHaveLength(0);
    expect(dashboard.newlyBlacklisted[0].value).toBe("919000000000");
    expect(dashboard.topCategoriesThisWeek[0].label).toBe(ScamCategory.Phishing);
  });

  it("lets an analyst open the reviewer dashboard", () => {
    const analyst = context.authService.register(
      "Asha",
      "asha@test.com",
      "Password1"
    );
    context.authService.login("admin@spamscam.local", "Admin1234");
    context.userManagement.changeRole(analyst.id, UserRole.Analyst);
    context.authService.login("asha@test.com", "Password1");

    const dashboard = dashboards.reviewerDashboard();
    expect(dashboard.pendingReviews).toEqual([]);
    expect(dashboard.pendingReviewDays).toBe(2);
  });
});

function spamResult(): DetectionResult {
  return new DetectionResult(
    98,
    Verdict.Scam,
    [new RuleHit("lookalike", "Look-alike domain", 30, "paypa1 vs paypal")],
    "scam"
  );
}

function phishingAnalysis(): AiCheckAnalysis {
  return new AiCheckAnalysis(
    "Look-alike domain",
    ScamCategory.Phishing,
    "Delete and report.",
    98,
    0,
    98,
    Verdict.Scam,
    "",
    true,
    "fallback"
  );
}
