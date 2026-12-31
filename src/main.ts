import { AiServiceFactory } from "./ai/AiServiceFactory";
import { SwitchingAiService } from "./ai/SwitchingAiService";
import { AppConfig } from "./config/AppConfig";
import { RuntimeSettings } from "./config/RuntimeSettings";
import { loadRuleConfig } from "./detection/RuleConfig";
import { AppError } from "./errors/AppError";
import { SqliteAdminSettingsRepository } from "./repositories/SqliteAdminSettingsRepository";
import { SqliteAuditLogRepository } from "./repositories/SqliteAuditLogRepository";
import { SqliteDatabase } from "./repositories/SqliteDatabase";
import { SqliteDetectionCheckRepository } from "./repositories/SqliteDetectionCheckRepository";
import { SqliteReportAnalyticsRepository } from "./repositories/SqliteReportAnalyticsRepository";
import { SqliteNotificationRepository } from "./repositories/SqliteNotificationRepository";
import { SqliteReportCountRepository } from "./repositories/SqliteReportCountRepository";
import { SqliteScamReportRepository } from "./repositories/SqliteScamReportRepository";
import { SqliteSourceListRepository } from "./repositories/SqliteSourceListRepository";
import { SqliteUserRepository } from "./repositories/SqliteUserRepository";
import { AdminConfigService } from "./services/AdminConfigService";
import { AnalyticsService } from "./services/AnalyticsService";
import { AuditService } from "./services/AuditService";
import { AuthService } from "./services/AuthService";
import { CheckHistoryService } from "./services/CheckHistoryService";
import { DashboardService } from "./services/DashboardService";
import { DetectionService } from "./services/DetectionService";
import { ExplanationService } from "./services/ExplanationService";
import { EmailCheckService } from "./services/EmailCheckService";
import { MessageCheckService } from "./services/MessageCheckService";
import { PaymentIdCheckService } from "./services/PaymentIdCheckService";
import { PhoneCheckService } from "./services/PhoneCheckService";
import { NotificationService } from "./services/NotificationService";
import { ReportService } from "./services/ReportService";
import { UrlCheckService } from "./services/UrlCheckService";
import { SessionService } from "./services/SessionService";
import { SourceListService } from "./services/SourceListService";
import { UserManagementService } from "./services/UserManagementService";
import { AlertPublisher } from "./notifications/AlertPublisher";
import { ConsoleAlertService } from "./notifications/ConsoleAlertService";
import { FileAlertService } from "./notifications/FileAlertService";
import { ConsoleApp } from "./ui/ConsoleApp";
import { ReadlinePrompt } from "./ui/ConsolePrompt";
import { PasswordHasher } from "./utils/PasswordHasher";

async function startApplication(): Promise<void> {
  const config = AppConfig.load();
  const database = new SqliteDatabase(config.databasePath);
  const users = new SqliteUserRepository(database);
  const sessions = new SessionService(config.sessionTimeoutMinutes);
  const auditService = new AuditService(
    new SqliteAuditLogRepository(database),
    sessions
  );
  const authService = new AuthService(
    users,
    new PasswordHasher(),
    sessions,
    config,
    () => new Date(),
    auditService
  );
  const userManagement = new UserManagementService(users, sessions, auditService);
  const sourceLists = new SourceListService(
    new SqliteSourceListRepository(database),
    sessions,
    () => new Date(),
    auditService
  );
  const reportCounts = new SqliteReportCountRepository(database);
  const scamReports = new SqliteScamReportRepository(database);
  const notificationRepository = new SqliteNotificationRepository(database);
  const ruleConfig = loadRuleConfig();
  const runtimeSettings = new RuntimeSettings(
    ruleConfig,
    config,
    new SqliteAdminSettingsRepository(database)
  );
  const adminConfigService = new AdminConfigService(
    runtimeSettings,
    sessions,
    auditService
  );
  const notificationService = new NotificationService(
    new AlertPublisher([
      new ConsoleAlertService(notificationRepository),
      new FileAlertService(config.notificationLogPath),
    ]),
    notificationRepository,
    users,
    scamReports,
    sessions,
    ruleConfig.pendingReviewDays
  );
  const detectionService = new DetectionService(
    ruleConfig,
    sourceLists,
    reportCounts,
    sessions,
    notificationService
  );
  const explanationService = new ExplanationService(
    new SwitchingAiService(() => runtimeSettings.currentAiService()),
    sessions,
    ruleConfig.thresholds,
    ruleConfig.maxAiScoreAdjustment,
    notificationService
  );
  const reportService = new ReportService(
    scamReports,
    reportCounts,
    sourceLists,
    sessions,
    database,
    ruleConfig.reportDuplicateWindowHours,
    () => new Date(),
    notificationService,
    ruleConfig.reportCountThreshold,
    auditService
  );
  const emailCheckService = new EmailCheckService(detectionService, sessions);
  const messageCheckService = new MessageCheckService(detectionService, sessions);
  const phoneCheckService = new PhoneCheckService(detectionService, sessions);
  const urlCheckService = new UrlCheckService(detectionService, sessions);
  const paymentIdCheckService = new PaymentIdCheckService(
    detectionService,
    sessions
  );
  const detectionChecks = new SqliteDetectionCheckRepository(database);
  const checkHistoryService = new CheckHistoryService(
    detectionChecks,
    sessions,
    () => new Date(),
    auditService
  );
  const analyticsService = new AnalyticsService(
    detectionChecks,
    new SqliteReportAnalyticsRepository(database),
    sessions,
    undefined,
    undefined,
    () => new Date(),
    auditService
  );
  const dashboardService = new DashboardService(
    sessions,
    checkHistoryService,
    reportService,
    notificationService,
    sourceLists,
    analyticsService,
    ruleConfig.pendingReviewDays
  );
  const consoleApp = new ConsoleApp(
    database,
    new ReadlinePrompt(),
    authService,
    sessions,
    userManagement,
    sourceLists,
    detectionService,
    emailCheckService,
    messageCheckService,
    phoneCheckService,
    urlCheckService,
    paymentIdCheckService,
    reportService,
    notificationService,
    explanationService,
    checkHistoryService,
    analyticsService,
    auditService,
    dashboardService,
    runtimeSettings,
    adminConfigService
  );

  await consoleApp.start();
}

startApplication().catch((error: unknown) => {
  const message =
    error instanceof AppError
      ? error.message
      : "The application failed to start.";
  console.error(message);
  process.exitCode = 1;
});
