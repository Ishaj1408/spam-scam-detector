import { SwitchingAiService } from "../../src/ai/SwitchingAiService";
import { AppConfig } from "../../src/config/AppConfig";
import { RuntimeSettings } from "../../src/config/RuntimeSettings";
import { loadRuleConfig } from "../../src/detection/RuleConfig";
import { AlertPublisher } from "../../src/notifications/AlertPublisher";
import { ConsoleAlertService } from "../../src/notifications/ConsoleAlertService";
import { SqliteAdminSettingsRepository } from "../../src/repositories/SqliteAdminSettingsRepository";
import { AdminConfigService } from "../../src/services/AdminConfigService";
import { AnalyticsService } from "../../src/services/AnalyticsService";
import { CheckHistoryService } from "../../src/services/CheckHistoryService";
import { DashboardService } from "../../src/services/DashboardService";
import { DetectionService } from "../../src/services/DetectionService";
import { EmailCheckService } from "../../src/services/EmailCheckService";
import { ExplanationService } from "../../src/services/ExplanationService";
import { MessageCheckService } from "../../src/services/MessageCheckService";
import { NotificationService } from "../../src/services/NotificationService";
import { PaymentIdCheckService } from "../../src/services/PaymentIdCheckService";
import { PhoneCheckService } from "../../src/services/PhoneCheckService";
import { ReportService } from "../../src/services/ReportService";
import { UrlCheckService } from "../../src/services/UrlCheckService";
import { ConsoleApp } from "../../src/ui/ConsoleApp";
import { ConsolePrompt } from "../../src/ui/ConsolePrompt";
import { AuthTestContext } from "./AuthTestContext";

class ScriptedPrompt implements ConsolePrompt {
  public constructor(private readonly answers: string[]) {}

  public async ask(): Promise<string> {
    const nextAnswer = this.answers.shift();
    if (nextAnswer === undefined) {
      throw new Error("Console script ran out of answers.");
    }

    return nextAnswer;
  }

  public close(): void {}

  public hasEnded(): boolean {
    return false;
  }
}

export function createConsoleApp(
  context: AuthTestContext,
  answers: string[]
): ConsoleApp {
  const notificationService = new NotificationService(
    new AlertPublisher([new ConsoleAlertService(context.notifications)]),
    context.notifications,
    context.users,
    context.scamReports,
    context.sessions,
    loadRuleConfig().pendingReviewDays,
    () => context.now
  );
  const ruleConfig = loadRuleConfig();
  const runtimeSettings = new RuntimeSettings(
    ruleConfig,
    AppConfig.load({
      DATABASE_PATH: ":memory:",
      ADMIN_EMAIL: "admin@spamscam.local",
      ADMIN_PASSWORD: "Admin1234",
    }),
    new SqliteAdminSettingsRepository(context.database)
  );
  runtimeSettings.load();
  const detectionService = new DetectionService(
    runtimeSettings.ruleConfig,
    context.sourceLists,
    context.reportCounts,
    context.sessions,
    notificationService
  );
  const explanationService = new ExplanationService(
    new SwitchingAiService(() => runtimeSettings.currentAiService()),
    context.sessions,
    runtimeSettings.ruleConfig.thresholds,
    runtimeSettings.ruleConfig.maxAiScoreAdjustment,
    notificationService
  );
  const reportService = new ReportService(
    context.scamReports,
    context.reportCounts,
    context.sourceLists,
    context.sessions,
    context.database,
    runtimeSettings.ruleConfig.reportDuplicateWindowHours,
    () => context.now,
    notificationService,
    runtimeSettings.ruleConfig.reportCountThreshold,
    context.auditService
  );
  const checkHistoryService = new CheckHistoryService(
    context.detectionChecks,
    context.sessions,
    () => context.now,
    context.auditService
  );
  const analyticsService = new AnalyticsService(
    context.detectionChecks,
    context.reportAnalytics,
    context.sessions,
    undefined,
    "data/exports-test",
    () => context.now,
    context.auditService
  );

  return new ConsoleApp(
    context.database,
    new ScriptedPrompt(answers),
    context.authService,
    context.sessions,
    context.userManagement,
    context.sourceLists,
    detectionService,
    new EmailCheckService(detectionService, context.sessions),
    new MessageCheckService(detectionService, context.sessions),
    new PhoneCheckService(detectionService, context.sessions),
    new UrlCheckService(detectionService, context.sessions),
    new PaymentIdCheckService(detectionService, context.sessions),
    reportService,
    notificationService,
    explanationService,
    checkHistoryService,
    analyticsService,
    context.auditService,
    new DashboardService(
      context.sessions,
      checkHistoryService,
      reportService,
      notificationService,
      context.sourceLists,
      analyticsService,
      runtimeSettings.ruleConfig.pendingReviewDays,
      () => context.now
    ),
    runtimeSettings,
    new AdminConfigService(
      runtimeSettings,
      context.sessions,
      context.auditService
    )
  );
}
