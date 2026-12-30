import { AppConfig } from "./config/AppConfig";
import { loadRuleConfig } from "./detection/RuleConfig";
import { AppError } from "./errors/AppError";
import { SqliteDatabase } from "./repositories/SqliteDatabase";
import { SqliteReportCountRepository } from "./repositories/SqliteReportCountRepository";
import { SqliteScamReportRepository } from "./repositories/SqliteScamReportRepository";
import { SqliteSourceListRepository } from "./repositories/SqliteSourceListRepository";
import { SqliteUserRepository } from "./repositories/SqliteUserRepository";
import { AuthService } from "./services/AuthService";
import { DetectionService } from "./services/DetectionService";
import { EmailCheckService } from "./services/EmailCheckService";
import { MessageCheckService } from "./services/MessageCheckService";
import { PaymentIdCheckService } from "./services/PaymentIdCheckService";
import { PhoneCheckService } from "./services/PhoneCheckService";
import { ReportService } from "./services/ReportService";
import { UrlCheckService } from "./services/UrlCheckService";
import { SessionService } from "./services/SessionService";
import { SourceListService } from "./services/SourceListService";
import { UserManagementService } from "./services/UserManagementService";
import { ConsoleApp } from "./ui/ConsoleApp";
import { ReadlinePrompt } from "./ui/ConsolePrompt";
import { PasswordHasher } from "./utils/PasswordHasher";

async function startApplication(): Promise<void> {
  const config = AppConfig.load();
  const database = new SqliteDatabase(config.databasePath);
  const users = new SqliteUserRepository(database);
  const sessions = new SessionService(config.sessionTimeoutMinutes);
  const authService = new AuthService(
    users,
    new PasswordHasher(),
    sessions,
    config
  );
  const userManagement = new UserManagementService(users, sessions);
  const sourceLists = new SourceListService(
    new SqliteSourceListRepository(database),
    sessions
  );
  const reportCounts = new SqliteReportCountRepository(database);
  const ruleConfig = loadRuleConfig();
  const detectionService = new DetectionService(
    ruleConfig,
    sourceLists,
    reportCounts,
    sessions
  );
  const reportService = new ReportService(
    new SqliteScamReportRepository(database),
    reportCounts,
    sourceLists,
    sessions,
    database,
    ruleConfig.reportDuplicateWindowHours
  );
  const emailCheckService = new EmailCheckService(detectionService, sessions);
  const messageCheckService = new MessageCheckService(detectionService, sessions);
  const phoneCheckService = new PhoneCheckService(detectionService, sessions);
  const urlCheckService = new UrlCheckService(detectionService, sessions);
  const paymentIdCheckService = new PaymentIdCheckService(
    detectionService,
    sessions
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
    reportService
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
