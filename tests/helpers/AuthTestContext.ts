import { AppConfig } from "../../src/config/AppConfig";
import { SchemaInitializer } from "../../src/repositories/SchemaInitializer";
import { SqliteDatabase } from "../../src/repositories/SqliteDatabase";
import { SqliteAuditLogRepository } from "../../src/repositories/SqliteAuditLogRepository";
import { SqliteDetectionCheckRepository } from "../../src/repositories/SqliteDetectionCheckRepository";
import { SqliteNotificationRepository } from "../../src/repositories/SqliteNotificationRepository";
import { SqliteReportAnalyticsRepository } from "../../src/repositories/SqliteReportAnalyticsRepository";
import { SqliteReportCountRepository } from "../../src/repositories/SqliteReportCountRepository";
import { SqliteScamReportRepository } from "../../src/repositories/SqliteScamReportRepository";
import { SqliteSourceListRepository } from "../../src/repositories/SqliteSourceListRepository";
import { SqliteUserRepository } from "../../src/repositories/SqliteUserRepository";
import { AuditService } from "../../src/services/AuditService";
import { AuthService } from "../../src/services/AuthService";
import { SessionService } from "../../src/services/SessionService";
import { SourceListService } from "../../src/services/SourceListService";
import { UserManagementService } from "../../src/services/UserManagementService";
import { PasswordHasher } from "../../src/utils/PasswordHasher";

export class AuthTestContext {
  public readonly database: SqliteDatabase;
  public readonly users: SqliteUserRepository;
  public readonly sessions: SessionService;
  public readonly authService: AuthService;
  public readonly userManagement: UserManagementService;
  public readonly sourceLists: SourceListService;
  public readonly reportCounts: SqliteReportCountRepository;
  public readonly scamReports: SqliteScamReportRepository;
  public readonly notifications: SqliteNotificationRepository;
  public readonly detectionChecks: SqliteDetectionCheckRepository;
  public readonly reportAnalytics: SqliteReportAnalyticsRepository;
  public readonly auditLogs: SqliteAuditLogRepository;
  public readonly auditService: AuditService;
  public now: Date;

  public constructor() {
    this.now = new Date("2026-12-22T00:00:00.000Z");
    this.database = new SqliteDatabase(":memory:");
    this.database.open();
    new SchemaInitializer(this.database).initialize();
    this.users = new SqliteUserRepository(this.database);
    this.sessions = new SessionService(15, () => this.now);
    this.auditLogs = new SqliteAuditLogRepository(this.database);
    this.auditService = new AuditService(
      this.auditLogs,
      this.sessions,
      () => this.now
    );
    const config = AppConfig.load({
      DATABASE_PATH: ":memory:",
      ADMIN_EMAIL: "admin@spamscam.local",
      ADMIN_PASSWORD: "Admin1234",
    });
    this.authService = new AuthService(
      this.users,
      new PasswordHasher(),
      this.sessions,
      config,
      () => this.now,
      this.auditService
    );
    this.userManagement = new UserManagementService(
      this.users,
      this.sessions,
      this.auditService
    );
    this.sourceLists = new SourceListService(
      new SqliteSourceListRepository(this.database),
      this.sessions,
      () => this.now,
      this.auditService
    );
    this.reportCounts = new SqliteReportCountRepository(this.database);
    this.scamReports = new SqliteScamReportRepository(this.database);
    this.notifications = new SqliteNotificationRepository(this.database);
    this.detectionChecks = new SqliteDetectionCheckRepository(this.database);
    this.reportAnalytics = new SqliteReportAnalyticsRepository(this.database);
    this.authService.ensureDefaultAdmin();
  }

  public close(): void {
    this.database.close();
  }
}
