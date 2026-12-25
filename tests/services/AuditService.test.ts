import { loadRuleConfig } from "../../src/detection/RuleConfig";
import { AppError } from "../../src/errors/AppError";
import { AuditAction } from "../../src/models/AuditAction";
import { CheckInput } from "../../src/models/CheckInput";
import { DetectionResult } from "../../src/models/DetectionResult";
import { InputType } from "../../src/models/InputType";
import { ReportRequest } from "../../src/models/ReportRequest";
import { RuleHit } from "../../src/models/RuleHit";
import { ScamCategory } from "../../src/models/ScamCategory";
import { SourceType } from "../../src/models/SourceType";
import { Verdict } from "../../src/models/Verdict";
import { AiCheckAnalysis } from "../../src/models/AiCheckAnalysis";
import { CheckHistoryService } from "../../src/services/CheckHistoryService";
import { ReportService } from "../../src/services/ReportService";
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
        88,
        Verdict.SpamScam,
        [new RuleHit("lookalike", "Look-alike domain", 30, "paypa1 vs paypal")],
        "spam"
      ),
      new AiCheckAnalysis(
        "Look-alike domain",
        ScamCategory.Phishing,
        "Delete and report.",
        88,
        0,
        88,
        Verdict.SpamScam,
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
});
