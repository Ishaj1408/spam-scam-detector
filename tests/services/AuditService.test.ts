import { loadRuleConfig } from "../../src/detection/RuleConfig";
import { AppError } from "../../src/errors/AppError";
import { AuditAction } from "../../src/models/AuditAction";
import { AuditLog } from "../../src/models/AuditLog";
import { CheckInput } from "../../src/models/CheckInput";
import { DetectionResult } from "../../src/models/DetectionResult";
import { InputType } from "../../src/models/InputType";
import { ReportRequest } from "../../src/models/ReportRequest";
import { RuleHit } from "../../src/models/RuleHit";
import { ScamCategory } from "../../src/models/ScamCategory";
import { SourceType } from "../../src/models/SourceType";
import { Verdict } from "../../src/models/Verdict";
import { AiCheckAnalysis } from "../../src/models/AiCheckAnalysis";
import { AuditLogRepository } from "../../src/repositories/AuditLogRepository";
import { AuditService } from "../../src/services/AuditService";
import { AuthService } from "../../src/services/AuthService";
import { CheckHistoryService } from "../../src/services/CheckHistoryService";
import { ReportService } from "../../src/services/ReportService";
import { AppConfig } from "../../src/config/AppConfig";
import { PasswordHasher } from "../../src/utils/PasswordHasher";
import { AuthTestContext } from "../helpers/AuthTestContext";

describe("AuditService", () => {
  let context: AuthTestContext;

  beforeEach(() => {
    context = new AuthTestContext();
  });

  afterEach(() => {
    context.close();
  });

  it("records registration and login without storing the password", () => {
    context.authService.register("Meenakshi", "meenakshi@test.com", "Password1");
    context.authService.login("meenakshi@test.com", "Password1");
    context.authService.login("admin@spamscam.local", "Admin1234");

    const logs = context.auditService.listAll();
    expect(logs.map((log) => log.action)).toEqual(
      expect.arrayContaining([AuditAction.Register, AuditAction.Login])
    );
    expect(JSON.stringify(logs)).not.toContain("Password1");
    expect(JSON.stringify(logs)).not.toContain("Admin1234");
  });

  it("records a failed login", () => {
    expect(() =>
      context.authService.login("admin@spamscam.local", "WrongPass1")
    ).toThrow(AppError);

    context.authService.login("admin@spamscam.local", "Admin1234");
    expect(
      context.auditService.listAll().some((log) => log.action === AuditAction.LoginFailed)
    ).toBe(true);
  });

  it("records checks and reports without the message body", () => {
    context.authService.register("Meenakshi", "meenakshi@test.com", "Password1");
    context.authService.login("meenakshi@test.com", "Password1");
    const history = new CheckHistoryService(
      context.detectionChecks,
      context.sessions,
      () => context.now,
      context.auditService
    );
    history.record(
      new CheckInput(
        InputType.Email,
        "support@paypa1-secure.com",
        "Suspended",
        "Secret body that must not be stored"
      ),
      new DetectionResult(
        98,
        Verdict.Scam,
        [new RuleHit("lookalike", "Look-alike domain", 30, "paypa1 vs paypal")],
        "scam"
      ),
      new AiCheckAnalysis(
        "Look-alike domain",
        ScamCategory.Phishing,
        "Delete and report.",
        88,
        0,
        98,
        Verdict.Scam,
        "",
        true,
        "fallback"
      )
    );

    const reports = new ReportService(
      context.scamReports,
      context.reportCounts,
      context.sourceLists,
      context.sessions,
      context.database,
      loadRuleConfig().reportDuplicateWindowHours,
      () => context.now,
      undefined,
      3,
      context.auditService
    );
    reports.submit(new ReportRequest(SourceType.Phone, "9000000000", "Asked for OTP"));
    context.authService.login("admin@spamscam.local", "Admin1234");
    reports.confirm("RPT-1001");

    const logs = context.auditService.listAll();
    expect(logs.map((log) => log.action)).toEqual(
      expect.arrayContaining([
        AuditAction.Check,
        AuditAction.ReportSubmit,
        AuditAction.ReportConfirm,
        AuditAction.ListAdd,
      ])
    );
    expect(JSON.stringify(logs)).not.toContain("Secret body");
  });

  it("blocks a normal user from viewing audit logs", () => {
    context.authService.register("Meenakshi", "meenakshi@test.com", "Password1");
    context.authService.login("meenakshi@test.com", "Password1");

    expect(() => context.auditService.listAll()).toThrow(AppError);
  });

  it("does not start a session when the login audit row cannot be saved", () => {
    context.authService.register("Meenakshi", "meenakshi@test.com", "Password1");
    const failingAudit = new AuditService(
      new FailingLoginAuditRepository(context.auditLogs),
      context.sessions,
      () => context.now
    );
    const authService = new AuthService(
      context.users,
      new PasswordHasher(),
      context.sessions,
      AppConfig.load({
        DATABASE_PATH: ":memory:",
        ADMIN_EMAIL: "admin@spamscam.local",
        ADMIN_PASSWORD: "Admin1234",
      }),
      () => context.now,
      failingAudit
    );

    expect(() =>
      authService.login("meenakshi@test.com", "Password1")
    ).toThrow("Could not save login audit.");
    expect(context.sessions.isActive()).toBe(false);
  });

  it("records LOGIN_FAILED when a locked account tries to log in", () => {
    context.authService.register("Meenakshi", "meenakshi@test.com", "Password1");
    for (let attempt = 0; attempt < 3; attempt += 1) {
      expect(() =>
        context.authService.login("meenakshi@test.com", "WrongPass1")
      ).toThrow(AppError);
    }

    expect(() =>
      context.authService.login("meenakshi@test.com", "Password1")
    ).toThrow("Account is locked for 5 minutes after 3 failed login attempts.");

    context.authService.login("admin@spamscam.local", "Admin1234");
    const logs = context.auditService.listAll();
    expect(
      logs.some(
        (log) =>
          log.action === AuditAction.LoginFailed &&
          log.detail === "Login failed: account locked"
      )
    ).toBe(true);
    expect(JSON.stringify(logs)).not.toContain("Password1");
  });

  it("returns only the 100 most recent audit logs", () => {
    for (let index = 1; index <= 105; index += 1) {
      context.auditLogs.save(
        new AuditLog(
          `AUD-${index}`,
          "USR-1000",
          AuditAction.Check,
          `CHK-${index}`,
          "Check recorded",
          new Date(Date.parse("2026-12-22T00:00:00.000Z") + index * 1000).toISOString()
        )
      );
    }

    context.authService.login("admin@spamscam.local", "Admin1234");
    const logs = context.auditService.listAll();

    expect(logs).toHaveLength(100);
    expect(logs[0].id).toBe("AUD-105");
    expect(logs.some((log) => log.id === "AUD-1")).toBe(false);
  });
});

class FailingLoginAuditRepository implements AuditLogRepository {
  public constructor(private readonly inner: AuditLogRepository) {}

  public nextLogId(): string {
    return this.inner.nextLogId();
  }

  public save(entry: AuditLog): void {
    if (entry.action === AuditAction.Login) {
      throw new Error("Could not save login audit.");
    }

    this.inner.save(entry);
  }

  public listAll(limit?: number): AuditLog[] {
    return this.inner.listAll(limit);
  }
}
